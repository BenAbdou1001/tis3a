import { Injectable } from '@nestjs/common';
import { BLOCKS } from '@tis3a/contracts';
import type {
    Block,
    HabitHistoryDayDto,
    HabitMinutes,
    HabitStatus,
    HabitWeekState,
} from '@tis3a/contracts';
import { clock, localDate } from '@common/clock/utils/clock.util';
import type {
    IPrayerBlock,
    IPrayerWeekCalendar,
} from '@common/prayer/interfaces/prayer.interface';
import {
    weekDays,
    weekOf as weekOfDate,
} from '@common/prayer/utils/prayer.week.util';
import {
    HabitsHistoryDays,
    HabitsSlippingDays,
    HabitsSlippingLateChecks,
} from '@modules/habits/constants/habits.constant';
import type { HabitsDto } from '@modules/habits/dtos/habits.dto';
import type {
    IHabitCheckDay,
    IHabitDay,
    IHabitStreak,
    IHabitWindow,
    IHabits,
    IHabitsItem,
} from '@modules/habits/interfaces/habits.interface';

const DayMs = 86_400_000;

/** A `YYYY-MM-DD` moved by whole days (UTC arithmetic, no daylight-saving shift). */
function shiftDate(date: string, days: number): string {
    return new Date(Date.parse(date) + days * DayMs).toISOString().slice(0, 10);
}

@Injectable()
export class HabitsUtil {
    /**
     * A habit's window on a day (domain-rules: Habits). In a `before_*` block it ends at the prayer, otherwise it starts
     * with the block; never longer than the block. A block that does not exist that day gives way to the nearest one that
     * does, first the neighbour across the same prayer gap (`before_isha` → `after_maghrib`), and keeps its own anchor.
     */
    habitWindow(
        block: Block,
        minutes: HabitMinutes,
        blocks: IPrayerBlock[],
    ): IHabitWindow {
        const index = BLOCKS.indexOf(block);
        const before = block.startsWith('before_');
        const toward = before ? -1 : 1;
        const order = [index];
        for (let step = 1; step < BLOCKS.length; step += 1) {
            order.push(index + toward * step, index - toward * step);
        }
        const host =
            order
                .map(i => blocks.find(({ name }) => name === BLOCKS[i]))
                .find(candidate => candidate?.exists) ??
            // shortcut: a day with no block at all cannot happen (after_isha always has room unless Isha is at midnight).
            blocks[index];
        const length = Math.min(minutes, host.durationMinutes);

        return {
            block: host.name,
            startMinute: before ? host.endMinute - length : host.startMinute,
            endMinute: before ? host.endMinute : host.startMinute + length,
            moved: host.name !== block,
        };
    }

    /** A habit's first day; an older row has none stored and began the day it was added. */
    firstDay(
        habit: Pick<IHabits, 'startsOn' | 'createdAt'>,
        timezone: string,
    ): string {
        return habit.startsOn ?? localDate(habit.createdAt, timezone);
    }

    /** The first day a habit added at this minute counts: today, or tomorrow once today's window is over. */
    startsOn(window: IHabitWindow, date: string, minute: number): string {
        return minute < window.endMinute ? date : shiftDate(date, 1);
    }

    /** Today's status at a local minute; the window end is exclusive, so a check at that minute is late. */
    status(
        window: IHabitWindow,
        minute: number,
        check: IHabitCheckDay | undefined,
    ): HabitStatus {
        if (check) {
            return check.late ? 'late' : 'done';
        }
        if (minute < window.startMinute) {
            return 'upcoming';
        }

        return minute < window.endMinute ? 'now' : 'missed';
    }

    /**
     * FR-01: the forgiving streak (domain-rules: Habits) and the record it is read from, one day per date from the
     * habit's first day to today. Walking back from a date, the latest miss of each user-week is forgiven (a rest day,
     * adding nothing) and an earlier miss of that week ends the streak. One forward pass gives the same: a done day adds
     * 1; a week's first miss keeps the streak; a later miss that week leaves only the days done since the previous miss.
     * Today not done yet is not a miss. `forgiven` marks the latest miss of each week as of today.
     */
    streaks(
        checks: IHabitCheckDay[],
        today: string,
        calendar: IPrayerWeekCalendar,
        firstDay: string,
    ): IHabitStreak & { days: IHabitDay[] } {
        // Dates come from the server's own calendar, so weekOf never sees an invalid one.
        const weekOf = (date: string) =>
            weekOfDate(date, calendar)?.start ?? date;
        const byDate = new Map(checks.map(check => [check.localDate, check]));
        // A habit that begins tomorrow, or a zone change: the record then starts today.
        const start = firstDay < today ? firstDay : today;
        const lastMiss = new Map<string, IHabitDay>();
        const days: IHabitDay[] = [];
        let streak = 0;
        let doneSinceMiss = 0;
        for (let date = start; date <= today; date = shiftDate(date, 1)) {
            const check = byDate.get(date);
            const day: IHabitDay = { date, check, streak, forgiven: false };
            if (check) {
                streak += 1;
                doneSinceMiss += 1;
            } else if (date !== today) {
                const week = weekOf(date);
                const previous = lastMiss.get(week);
                if (previous) {
                    previous.forgiven = false;
                    streak = doneSinceMiss;
                }
                day.forgiven = true;
                lastMiss.set(week, day);
                doneSinceMiss = 0;
            }
            day.streak = streak;
            days.push(day);
        }
        const first = days.findIndex(day => day.check);
        const counted =
            first < 0
                ? []
                : days
                      .slice(first)
                      .filter(day => day.date !== today || day.check);

        return {
            current: days.at(-1)?.streak ?? 0,
            best: days.reduce((best, day) => Math.max(best, day.streak), 0),
            restDayUsedThisWeek: lastMiss.has(weekOf(today)),
            consistency: counted.length
                ? counted.filter(day => day.check).length / counted.length
                : 0,
            days,
        };
    }

    /** The days of the user-week holding today (7, fewer in the short week), from the record `streaks` returns. */
    week(
        days: IHabitDay[],
        today: string,
        calendar: IPrayerWeekCalendar,
    ): { date: string; state: HabitWeekState }[] {
        const byDate = new Map(days.map(day => [day.date, day]));
        const state = (date: string): HabitWeekState => {
            const day = byDate.get(date);
            if (date > today) {
                return 'ahead';
            }
            if (!day) {
                return 'none';
            }
            if (day.check) {
                return day.check.late ? 'late' : 'done';
            }
            if (date === today) {
                return 'today';
            }

            return day.forgiven ? 'rest' : 'missed';
        };

        const week = weekOfDate(today, calendar);

        return (week ? weekDays(week) : []).map(date => ({
            date,
            state: state(date),
        }));
    }

    /** FR-04: 3 or more late check-offs in the 7 days ending today. */
    slipping(checks: IHabitCheckDay[], today: string): boolean {
        const from = shiftDate(today, 1 - HabitsSlippingDays);

        return (
            checks.filter(
                check =>
                    check.late &&
                    check.localDate >= from &&
                    check.localDate <= today,
            ).length >= HabitsSlippingLateChecks
        );
    }

    /** FR-03: 365 days ending today, oldest first; days before the habit existed are empty. */
    history(days: IHabitDay[], today: string): HabitHistoryDayDto[] {
        const byDate = new Map(days.map(day => [day.date, day]));

        return Array.from({ length: HabitsHistoryDays }, (_, i) => {
            const date = shiftDate(today, i + 1 - HabitsHistoryDays);
            const day = byDate.get(date);

            return {
                date,
                done: Boolean(day?.check),
                late: day?.check?.late ?? false,
                streakAtDate: day?.streak ?? 0,
                forgiven: day?.forgiven ?? false,
            };
        });
    }

    mapDto(habit: IHabitsItem): HabitsDto {
        return {
            id: habit.id,
            name: habit.name,
            swatch: habit.swatch,
            block: habit.block,
            minutes: habit.minutes,
            position: habit.position,
            window: {
                block: habit.window.block,
                start: clock(habit.window.startMinute),
                end: clock(habit.window.endMinute),
                moved: habit.window.moved,
            },
            status: habit.status,
            streak: habit.streak,
            week: habit.week,
            slipping: habit.slipping,
        };
    }
}
