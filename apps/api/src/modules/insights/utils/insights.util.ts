import { Injectable } from '@nestjs/common';
import { PRAYER_PERIODS, PRAYERS } from '@tis3a/contracts';
import type {
    InsightsAreaDto,
    InsightsBarDto,
    InsightsDto,
    InsightsFocusDto,
    InsightsHabitDto,
    InsightsObservationDto,
    InsightsPeriodDto,
} from '@tis3a/contracts';
import { localDate } from '@common/clock/utils/clock.util';
import type {
    IPrayerWeek,
    IPrayerWeekCalendar,
} from '@common/prayer/interfaces/prayer.interface';
import { weekOf } from '@common/prayer/utils/prayer.week.util';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { IHabitsRecords } from '@modules/habits/interfaces/habits.interface';
import {
    InsightsDailyBarsMaxDays,
    InsightsRangeMaxDays,
} from '@modules/insights/constants/insights.constant';
import type {
    IInsightsAreaFigures,
    IInsightsSession,
    IInsightsSource,
} from '@modules/insights/interfaces/insights.interface';

const DayMs = 86_400_000;
const DayMinutes = 1440;
const Percent = 100;
const ObservationsMax = 4;
const ObservationMinSessions = 3;
const PeriodSharePct = 40;
const PlanGapMinutes = 60;
const PlanGapPct = 30;
const HabitMinDays = 5;
const HabitSteadyPct = 85;
const HabitWeakPct = 60;
const HabitLateDays = 3;
const ChangeMinutes = 10;

@Injectable()
export class InsightsUtil {
    private utc(date: string): number {
        const [year, month, day] = date.split('-').map(Number);

        return Date.UTC(year, month - 1, day);
    }

    private sum(list: { minutes: number }[]): number {
        return list.reduce((total, item) => total + item.minutes, 0);
    }

    private pct(part: number, whole: number): number {
        return Math.round((part / whole) * Percent);
    }

    /** `date` moved by whole days (UTC arithmetic, no daylight-saving shift). */
    addDays(date: string, days: number): string {
        return new Date(this.utc(date) + days * DayMs)
            .toISOString()
            .slice(0, 10);
    }

    /** Days from `from` to `to`, both included. */
    countDays(from: string, to: string): number {
        return Math.round((this.utc(to) - this.utc(from)) / DayMs) + 1;
    }

    /** Every date from `from` to `to`, both included (empty when `to` is before `from`). */
    datesBetween(from: string, to: string): string[] {
        return Array.from(
            { length: Math.max(0, this.countDays(from, to)) },
            (_, i) => this.addDays(from, i),
        );
    }

    /** FR-02: a range runs forward and holds at most 366 days. */
    rangeTooLong(from: string, to: string): boolean {
        return this.countDays(from, to) > InsightsRangeMaxDays;
    }

    /**
     * The equivalent earlier period: same length, cut at the same distance as today cuts this one (this week Mon–Wed
     * against last week Mon–Wed). `null` when no day of the period has elapsed.
     */
    previousRange(
        from: string,
        to: string,
        today: string,
    ): { from: string; to: string } | null {
        const end = to < today ? to : today;
        if (end < from) {
            return null;
        }
        const length = this.countDays(from, to);

        return {
            from: this.addDays(from, -length),
            to: this.addDays(end, -length),
        };
    }

    /** Domain rule: focused minutes, sessions, active days (elapsed days with a session) and the rounded average. */
    focus(sessions: IInsightsSession[]): InsightsFocusDto {
        const minutes = this.sum(sessions);

        return {
            minutes,
            sessions: sessions.length,
            activeDays: new Set(sessions.map(session => session.localDate))
                .size,
            averageMinutes: sessions.length
                ? Math.round(minutes / sessions.length)
                : 0,
        };
    }

    /**
     * Domain rule: six periods bounded by each day's prayers. Minutes split across the periods a session overlaps
     * (minutes past midnight stay in the last one); the session counts in the period it started.
     */
    periods(sessions: IInsightsSession[], days: IDay[]): InsightsPeriodDto[] {
        const rows = PRAYER_PERIODS.map(period => ({
            period,
            minutes: 0,
            sessions: 0,
            startedMinutes: 0,
        }));
        const last = rows.length - 1;
        for (const session of sessions) {
            const day = days.find(
                candidate => candidate.date === session.localDate,
            );
            if (!day) {
                continue;
            }
            const edges = [
                0,
                ...PRAYERS.map(prayer => day.times.minutes[prayer]),
                DayMinutes,
            ];
            const start = session.startMinute;
            const end = start + session.minutes;
            rows.forEach((row, i) => {
                const upper = i === last ? Infinity : edges[i + 1];
                row.minutes += Math.max(
                    0,
                    Math.min(end, upper) - Math.max(start, edges[i]),
                );
            });
            const at = edges.findLastIndex(
                (edge, i) => i <= last && start >= edge,
            );
            rows[at].sessions += 1;
            rows[at].startedMinutes += session.minutes;
        }

        return rows.map(({ startedMinutes, ...row }) => ({
            ...row,
            averageMinutes: row.sessions
                ? Math.round(startedMinutes / row.sessions)
                : 0,
        }));
    }

    /** Plan areas first (planned order), then areas with logged time only; logged counts only days with a plan. */
    areas(
        planned: { areaId: string; minutes: number }[],
        planDates: string[],
        sessions: IInsightsSession[],
    ): IInsightsAreaFigures[] {
        const onPlan = sessions.filter(session =>
            planDates.includes(session.localDate),
        );
        const logged = (areaId: string): number =>
            this.sum(onPlan.filter(session => session.areaId === areaId));
        const others = [...new Set(onPlan.map(s => s.areaId))].filter(
            areaId => !planned.some(entry => entry.areaId === areaId),
        );

        return [
            ...planned.map(({ areaId, minutes }) => ({
                areaId,
                plannedMinutes: minutes,
                loggedMinutes: logged(areaId),
            })),
            ...others.map(areaId => ({
                areaId,
                plannedMinutes: 0,
                loggedMinutes: logged(areaId),
            })),
        ];
    }

    /** One bar per day up to 31 days, else one per user-week (the short week too) from the week holding `from`. */
    bars(
        from: string,
        to: string,
        calendar: IPrayerWeekCalendar,
        sessions: IInsightsSession[],
    ): { barUnit: InsightsDto['barUnit']; bars: InsightsBarDto[] } {
        if (this.countDays(from, to) <= InsightsDailyBarsMaxDays) {
            return {
                barUnit: 'day',
                bars: this.datesBetween(from, to).map(date => ({
                    start: date,
                    minutes: this.sum(
                        sessions.filter(session => session.localDate === date),
                    ),
                })),
            };
        }
        const weeks: IPrayerWeek[] = [];
        // Dates come from the server's own calendar, so weekOf never sees an invalid one.
        for (
            let week = weekOf(from, calendar);
            week && week.start <= to;
            week = weekOf(this.addDays(week.end, 1), calendar)
        ) {
            weeks.push(week);
        }

        return {
            barUnit: 'week',
            bars: weeks.map(({ start, end }) => {
                return {
                    start,
                    minutes: this.sum(
                        sessions.filter(
                            session =>
                                session.localDate >= start &&
                                session.localDate <= end,
                        ),
                    ),
                };
            }),
        };
    }

    /**
     * Domain rule: days on record run from the habit's creation (local date) to today, inside the period; today counts
     * only once it is done. Late check-offs count as done.
     */
    habits(
        { habits, checks }: IHabitsRecords,
        from: string,
        to: string,
        today: string,
        timezone: string,
    ): InsightsHabitDto[] {
        return habits.map(habit => {
            const created = localDate(habit.createdAt, timezone);
            const own = checks.filter(check => check.habitId === habit.id);
            const dates = this.datesBetween(
                created > from ? created : from,
                to < today ? to : today,
            );
            const done = own.filter(check => dates.includes(check.localDate));
            const daysOnRecord =
                dates.length -
                (dates.includes(today) &&
                !done.some(check => check.localDate === today)
                    ? 1
                    : 0);

            return {
                habitId: habit.id,
                daysOnRecord,
                done: done.length,
                late: done.filter(check => check.late).length,
                ratePct: daysOnRecord
                    ? this.pct(done.length, daysOnRecord)
                    : null,
            };
        });
    }

    /**
     * FR-04, FR-05: rule-based observations above their thresholds, at most 4, in priority order; none with fewer than
     * 3 sessions. Thresholds compare exact figures (cross-multiplied), never rounded ones.
     */
    observations(input: {
        focus: InsightsFocusDto;
        previous: InsightsFocusDto | null;
        periods: InsightsPeriodDto[];
        areas: IInsightsAreaFigures[];
        planned: { areaId: string }[];
        habits: InsightsHabitDto[];
    }): InsightsObservationDto[] {
        const { focus, previous, periods, areas, planned, habits } = input;
        if (focus.sessions < ObservationMinSessions || focus.minutes === 0) {
            return [];
        }
        const out: InsightsObservationDto[] = [];

        const top = periods.reduce((best, row) =>
            row.minutes > best.minutes ? row : best,
        );
        if (top.minutes * Percent >= PeriodSharePct * focus.minutes) {
            out.push({
                key: 'periodShare',
                params: {
                    period: top.period,
                    sharePct: this.pct(top.minutes, focus.minutes),
                    minutes: top.minutes,
                    totalMinutes: focus.minutes,
                    sessions: focus.sessions,
                },
            });
        }

        const gap = (area: IInsightsAreaFigures): number =>
            Math.abs(area.loggedMinutes - area.plannedMinutes);
        const widest = areas
            .filter(area => planned.some(entry => entry.areaId === area.areaId))
            .filter(
                area =>
                    gap(area) >= PlanGapMinutes &&
                    gap(area) * Percent >=
                        PlanGapPct *
                            Math.max(area.loggedMinutes, area.plannedMinutes),
            )
            .reduce<IInsightsAreaFigures | undefined>(
                (best, area) => (!best || gap(area) > gap(best) ? area : best),
                undefined,
            );
        if (widest) {
            out.push({
                key: 'planGap',
                params: {
                    areaId: widest.areaId,
                    plannedMinutes: widest.plannedMinutes,
                    loggedMinutes: widest.loggedMinutes,
                },
            });
        }

        // a.done / a.days compared with b.done / b.days without division
        const rate = (a: InsightsHabitDto, b: InsightsHabitDto): number =>
            a.done * b.daysOnRecord - b.done * a.daysOnRecord;
        const rated = habits.filter(h => h.daysOnRecord >= HabitMinDays);
        const steadiest = rated.reduce<InsightsHabitDto | undefined>(
            (best, h) =>
                !best ||
                rate(h, best) > 0 ||
                (rate(h, best) === 0 && h.daysOnRecord > best.daysOnRecord)
                    ? h
                    : best,
            undefined,
        );
        if (
            steadiest &&
            steadiest.done * Percent >= HabitSteadyPct * steadiest.daysOnRecord
        ) {
            out.push({
                key: 'habitSteady',
                params: {
                    habitId: steadiest.habitId,
                    done: steadiest.done,
                    daysOnRecord: steadiest.daysOnRecord,
                },
            });
        }
        const weakest = rated.reduce<InsightsHabitDto | undefined>(
            (worst, h) => (!worst || rate(h, worst) < 0 ? h : worst),
            undefined,
        );
        if (
            // Disjoint from habitSteady (< 60 % vs ≥ 85 %), so a lone habit can be weak.
            weakest &&
            weakest.done * Percent < HabitWeakPct * weakest.daysOnRecord
        ) {
            out.push({
                key: 'habitWeak',
                params: {
                    habitId: weakest.habitId,
                    missed: weakest.daysOnRecord - weakest.done,
                    daysOnRecord: weakest.daysOnRecord,
                },
            });
        }
        const latest = habits.reduce<InsightsHabitDto | undefined>(
            (most, h) => (!most || h.late > most.late ? h : most),
            undefined,
        );
        if (latest && latest.late >= HabitLateDays) {
            out.push({
                key: 'habitLate',
                params: {
                    habitId: latest.habitId,
                    late: latest.late,
                    done: latest.done,
                },
            });
        }

        if (previous && previous.sessions >= ObservationMinSessions) {
            const change = Math.round(
                focus.minutes / focus.sessions -
                    previous.minutes / previous.sessions,
            );
            if (Math.abs(change) >= ChangeMinutes) {
                out.push({
                    key: 'changeVsPrevious',
                    params: {
                        averageMinutes: focus.averageMinutes,
                        previousAverageMinutes: previous.averageMinutes,
                    },
                });
            }
        }

        return out.slice(0, ObservationsMax);
    }

    mapDto(source: IInsightsSource): InsightsDto {
        const { from, to, sessions } = source;
        const focus = this.focus(sessions);
        const previous = source.previousSessions
            ? this.focus(source.previousSessions)
            : null;
        const periods = this.periods(sessions, source.days);
        const figures = this.areas(
            source.plannedMinutes,
            source.planDates,
            sessions,
        );
        // Areas are never deleted, only archived, so every id is found; a missing one is dropped, never nameless.
        const areas: InsightsAreaDto[] = figures.flatMap(row => {
            const area = source.areas.find(({ id }) => id === row.areaId);

            return area
                ? [{ ...row, name: area.name, swatch: area.swatch }]
                : [];
        });
        const habits = this.habits(
            source.habits,
            from,
            to,
            source.today,
            source.timezone,
        );

        return {
            from,
            to,
            focus,
            previous,
            areas,
            periods,
            ...this.bars(from, to, source.calendar, sessions),
            habits,
            observations: this.observations({
                focus,
                previous,
                periods,
                areas,
                planned: source.plannedMinutes,
                habits,
            }),
        };
    }
}
