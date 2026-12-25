import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { Injectable } from '@nestjs/common';
import { calendarOf } from '@common/prayer/utils/prayer.week.util';
import { SWATCHES } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate, localMinute } from '@common/clock/utils/clock.util';
import { DaysDomain } from '@modules/days/domains/days.domain';
import type { IDay } from '@modules/days/interfaces/days.interface';
import { DaysUtil } from '@modules/days/utils/days.util';
import type { HabitsCreateRequestDto } from '@modules/habits/dtos/request/habits.create.request.dto';
import type { HabitsUpdateRequestDto } from '@modules/habits/dtos/request/habits.update.request.dto';
import { HabitsAlreadyCheckedException } from '@modules/habits/exceptions/habits.already-checked.exception';
import { HabitsNotFoundException } from '@modules/habits/exceptions/habits.not-found.exception';
import { HabitsNotTodayException } from '@modules/habits/exceptions/habits.not-today.exception';
import type {
    IHabitCheckDay,
    IHabitDay,
    IHabits,
    IHabitsAt,
    IHabitsItem,
    IHabitsRecords,
} from '@modules/habits/interfaces/habits.interface';
import { HabitsRepository } from '@modules/habits/repositories/habits.repository';
import { HabitsUtil } from '@modules/habits/utils/habits.util';
import { UsersDomain } from '@modules/users/domains/users.domain';

const DayMinutes = 1440;

@Injectable()
export class HabitsDomain {
    constructor(
        private readonly habitsRepository: HabitsRepository,
        private readonly habitsUtil: HabitsUtil,
        private readonly usersDomain: UsersDomain,
        private readonly daysDomain: DaysDomain,
        private readonly daysUtil: DaysUtil,
        private readonly clockService: ClockService,
    ) {}

    /** The user's day, local minute and week start now. */
    private async at(userId: string): Promise<IHabitsAt & { now: Date }> {
        const now = this.clockService.now();
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);

        return {
            now,
            day: await this.daysDomain.dayFor(userId, localDate(now, timezone)),
            minute: localMinute(now, timezone),
            calendar: calendarOf(settings),
        };
    }

    private async requireActive(userId: string, id: string): Promise<IHabits> {
        const habit = await this.habitsRepository.findOneActive(userId, id);
        if (!habit) {
            throw new HabitsNotFoundException();
        }

        return habit;
    }

    private async getOne(userId: string, id: string): Promise<IHabitsItem> {
        const habit = (await this.getList(userId)).find(
            candidate => candidate.id === id,
        );
        if (!habit) {
            throw new HabitsNotFoundException();
        }

        return habit;
    }

    /** Today, or yesterday until today's Isha: as long as that day can still be closed. */
    private async requireCheckable(
        userId: string,
        date?: string,
    ): Promise<{ now: Date; day: IDay; minute: number }> {
        const at = await this.at(userId);
        if (!date || date === at.day.date) {
            return at;
        }
        if (
            this.daysUtil.countDays(date, at.day.date) !== 2 ||
            at.now >= at.day.times.instants.isha
        ) {
            throw new HabitsNotTodayException();
        }

        return {
            now: at.now,
            day: await this.daysDomain.dayFor(userId, date),
            minute: DayMinutes,
        };
    }

    /** Where its record begins; a habit ticked the evening it was added, before its first day, keeps that tick. */
    private recordStart(startsOn: string, checks: IHabitCheckDay[]): string {
        const first = checks[0]?.localDate;

        return first && first < startsOn ? first : startsOn;
    }

    /** The user's active habits and their checks; Today caches this and computes the list per request. */
    async getRecords(userId: string): Promise<IHabitsRecords> {
        const [habits, checks] = await Promise.all([
            this.habitsRepository.findActive(userId),
            this.habitsRepository.findChecks(userId),
        ]);

        return { habits, checks };
    }

    /** Each habit with today's window, status, streak, week and slipping flag, at one instant. */
    listAt(
        { habits, checks }: IHabitsRecords,
        { day, minute, calendar }: IHabitsAt,
    ): IHabitsItem[] {
        const today = day.date;

        return habits.map(habit => {
            const own = checks.filter(check => check.habitId === habit.id);
            const startsOn = this.habitsUtil.firstDay(habit, day.timezone);
            const window = this.habitsUtil.habitWindow(
                habit.block,
                habit.minutes,
                day.blocks,
            );
            const check = own.find(({ localDate }) => localDate === today);
            const { days, ...streak } = this.habitsUtil.streaks(
                own,
                today,
                calendar,
                this.recordStart(startsOn, own),
            );

            return {
                ...habit,
                window,
                status:
                    startsOn > today && !check
                        ? 'tomorrow'
                        : this.habitsUtil.status(window, minute, check),
                streak,
                week: this.habitsUtil.week(days, today, calendar),
                slipping: this.habitsUtil.slipping(own, today),
            };
        });
    }

    /** FR-02: active habits by position. */
    async getList(userId: string): Promise<IHabitsItem[]> {
        const [records, at] = await Promise.all([
            this.getRecords(userId),
            this.at(userId),
        ]);

        return this.listAt(records, at);
    }

    /** FR-03: the habit's record from its first day to today, for its 365-day history. */
    async getHistory(
        userId: string,
        id: string,
    ): Promise<{ days: IHabitDay[]; today: string }> {
        const habit = await this.requireActive(userId, id);
        const [checks, { day, calendar }] = await Promise.all([
            this.habitsRepository.findChecks(userId, id),
            this.at(userId),
        ]);
        const { days } = this.habitsUtil.streaks(
            checks,
            day.date,
            calendar,
            this.recordStart(
                this.habitsUtil.firstDay(habit, day.timezone),
                checks,
            ),
        );

        return { days, today: day.date };
    }

    /** Placed last; without a swatch it gets the first one. Added after its time, it begins tomorrow. */
    async create(
        userId: string,
        { name, swatch, block, minutes }: HabitsCreateRequestDto,
    ): Promise<IHabitsItem> {
        const { day, minute } = await this.at(userId);
        const created = await this.habitsRepository.create(userId, {
            name,
            swatch: swatch ?? SWATCHES[0],
            block,
            minutes,
            startsOn: this.habitsUtil.startsOn(
                this.habitsUtil.habitWindow(block, minutes, day.blocks),
                day.date,
                minute,
            ),
        });

        return this.getOne(userId, created.id);
    }

    /** Changes only what is given. */
    async update(
        userId: string,
        id: string,
        changes: HabitsUpdateRequestDto,
    ): Promise<IHabitsItem> {
        if (!(await this.habitsRepository.update(userId, id, changes))) {
            throw new HabitsNotFoundException();
        }

        return this.getOne(userId, id);
    }

    /** Archives the habit; its checks stay on record. */
    async archive(userId: string, id: string): Promise<void> {
        if (!(await this.habitsRepository.archive(userId, id))) {
            throw new HabitsNotFoundException();
        }
    }

    /** Checks the habit off for today, or yesterday; late once its window has ended. */
    async check(
        userId: string,
        id: string,
        date?: string,
    ): Promise<IHabitsItem> {
        const habit = await this.requireActive(userId, id);
        const { now, day, minute } = await this.requireCheckable(userId, date);
        const window = this.habitsUtil.habitWindow(
            habit.block,
            habit.minutes,
            day.blocks,
        );
        const check = await this.habitsRepository.createCheck(userId, {
            habitId: id,
            localDate: day.date,
            checkedAt: now,
            // Before its first day it is early, not late.
            late:
                minute >= window.endMinute &&
                day.date >= this.habitsUtil.firstDay(habit, day.timezone),
        });
        if (!check) {
            // Archived since it was read, or checked already that day.
            await this.requireActive(userId, id);
            throw new HabitsAlreadyCheckedException();
        }

        return this.getOne(userId, id);
    }

    /** Undoes a check of today, or of yesterday; an older one cannot be undone. */
    async uncheck(
        userId: string,
        id: string,
        date?: string,
    ): Promise<IHabitsItem> {
        await this.requireActive(userId, id);
        const { day } = await this.requireCheckable(userId, date);
        if (!(await this.habitsRepository.deleteCheck(userId, id, day.date))) {
            throw new HabitsNotTodayException();
        }

        return this.getOne(userId, id);
    }

    /** Starting fresh: all of the user's habits; their checks go with them. */
    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.habitsRepository.deleteAll(userId, tx);
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.habitsRepository.findAllForExport(userId);
    }
}
