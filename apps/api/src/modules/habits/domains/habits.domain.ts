import { Injectable } from '@nestjs/common';
import { SWATCHES } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate, localMinute } from '@common/clock/utils/clock.util';
import { DaysDomain } from '@modules/days/domains/days.domain';
import type { HabitsCreateRequestDto } from '@modules/habits/dtos/request/habits.create.request.dto';
import type { HabitsUpdateRequestDto } from '@modules/habits/dtos/request/habits.update.request.dto';
import { HabitsAlreadyCheckedException } from '@modules/habits/exceptions/habits.already-checked.exception';
import { HabitsNotFoundException } from '@modules/habits/exceptions/habits.not-found.exception';
import { HabitsNotTodayException } from '@modules/habits/exceptions/habits.not-today.exception';
import type {
    IHabitCheck,
    IHabits,
    IHabitsToday,
} from '@modules/habits/interfaces/habits.interface';
import { HabitsRepository } from '@modules/habits/repositories/habits.repository';
import { HabitsUtil } from '@modules/habits/utils/habits.util';
import { UsersDomain } from '@modules/users/domains/users.domain';

@Injectable()
export class HabitsDomain {
    constructor(
        private readonly habitsRepository: HabitsRepository,
        private readonly habitsUtil: HabitsUtil,
        private readonly usersDomain: UsersDomain,
        private readonly daysDomain: DaysDomain,
        private readonly clockService: ClockService,
    ) {}

    /** The user's local date and minute now, and a mapper giving each habit today's window and status. */
    private async today(userId: string) {
        const now = this.clockService.now();
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const date = localDate(now, timezone);
        const minute = localMinute(now, timezone);
        const { blocks } = await this.daysDomain.dayFor(userId, date);
        const window = (habit: IHabits) =>
            this.habitsUtil.habitWindow(habit.block, habit.minutes, blocks);
        const withStatus = (
            habit: IHabits,
            check: IHabitCheck | undefined,
        ): IHabitsToday => {
            const today = window(habit);

            return {
                ...habit,
                window: today,
                status: this.habitsUtil.status(today, minute, check),
            };
        };

        return { now, date, minute, window, withStatus };
    }

    private async requireActive(userId: string, id: string): Promise<IHabits> {
        const habit = await this.habitsRepository.findOneActive(userId, id);
        if (!habit) {
            throw new HabitsNotFoundException();
        }

        return habit;
    }

    /** Active habits by position, with today's window and status. */
    async getList(userId: string): Promise<IHabitsToday[]> {
        const { date, withStatus } = await this.today(userId);
        const [habits, checks] = await Promise.all([
            this.habitsRepository.findActive(userId),
            this.habitsRepository.findChecks(userId, date),
        ]);

        return habits.map(habit =>
            withStatus(
                habit,
                checks.find(check => check.habitId === habit.id),
            ),
        );
    }

    /** Placed last; without a swatch it gets the first one. */
    async create(
        userId: string,
        { name, swatch, block, minutes }: HabitsCreateRequestDto,
    ): Promise<IHabitsToday> {
        const { withStatus } = await this.today(userId);
        const created = await this.habitsRepository.create(userId, {
            name,
            swatch: swatch ?? SWATCHES[0],
            block,
            minutes,
        });

        return withStatus(created, undefined);
    }

    /** Changes only what is given. */
    async update(
        userId: string,
        id: string,
        changes: HabitsUpdateRequestDto,
    ): Promise<IHabitsToday> {
        const { date, withStatus } = await this.today(userId);
        const updated = await this.habitsRepository.update(userId, id, changes);
        if (!updated) {
            throw new HabitsNotFoundException();
        }
        const checks = await this.habitsRepository.findChecks(userId, date);

        return withStatus(
            updated,
            checks.find(check => check.habitId === id),
        );
    }

    /** Archives the habit; its checks stay on record. */
    async archive(userId: string, id: string): Promise<void> {
        if (!(await this.habitsRepository.archive(userId, id))) {
            throw new HabitsNotFoundException();
        }
    }

    /** Checks the habit off for today; late once its window has ended. */
    async check(userId: string, id: string): Promise<IHabitsToday> {
        const habit = await this.requireActive(userId, id);
        const { now, date, minute, window, withStatus } =
            await this.today(userId);
        const check = await this.habitsRepository.createCheck(userId, {
            habitId: id,
            localDate: date,
            checkedAt: now,
            late: minute >= window(habit).endMinute,
        });
        if (!check) {
            // Archived since it was read, or checked already today.
            await this.requireActive(userId, id);
            throw new HabitsAlreadyCheckedException();
        }

        return withStatus(habit, check);
    }

    /** Undoes today's check; an older one cannot be undone. */
    async uncheck(userId: string, id: string): Promise<IHabitsToday> {
        const habit = await this.requireActive(userId, id);
        const { date, withStatus } = await this.today(userId);
        if (!(await this.habitsRepository.deleteCheck(userId, id, date))) {
            throw new HabitsNotTodayException();
        }

        return withStatus(habit, undefined);
    }
}
