import { Injectable } from '@nestjs/common';
import type { HabitHistoryDayDto } from '@tis3a/contracts';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { HabitsDomain } from '@modules/habits/domains/habits.domain';
import type { HabitsDto } from '@modules/habits/dtos/habits.dto';
import type { HabitsCreateRequestDto } from '@modules/habits/dtos/request/habits.create.request.dto';
import type { HabitsUpdateRequestDto } from '@modules/habits/dtos/request/habits.update.request.dto';
import { HabitsUtil } from '@modules/habits/utils/habits.util';

@Injectable()
export class HabitsHttpService {
    constructor(
        private readonly habitsDomain: HabitsDomain,
        private readonly habitsUtil: HabitsUtil,
    ) {}

    async getList(userId: string): Promise<IResponseReturn<HabitsDto[]>> {
        const habits = await this.habitsDomain.getList(userId);

        return { data: habits.map(habit => this.habitsUtil.mapDto(habit)) };
    }

    async getHistory(
        userId: string,
        id: string,
    ): Promise<IResponseReturn<HabitHistoryDayDto[]>> {
        const { days, today } = await this.habitsDomain.getHistory(userId, id);

        return { data: this.habitsUtil.history(days, today) };
    }

    async create(
        userId: string,
        body: HabitsCreateRequestDto,
    ): Promise<IResponseReturn<HabitsDto>> {
        const habit = await this.habitsDomain.create(userId, body);

        return { data: this.habitsUtil.mapDto(habit) };
    }

    async update(
        userId: string,
        id: string,
        body: HabitsUpdateRequestDto,
    ): Promise<IResponseReturn<HabitsDto>> {
        const habit = await this.habitsDomain.update(userId, id, body);

        return { data: this.habitsUtil.mapDto(habit) };
    }

    async archive(userId: string, id: string): Promise<void> {
        await this.habitsDomain.archive(userId, id);
    }

    async check(
        userId: string,
        id: string,
        date?: string,
    ): Promise<IResponseReturn<HabitsDto>> {
        const habit = await this.habitsDomain.check(userId, id, date);

        return { data: this.habitsUtil.mapDto(habit) };
    }

    async uncheck(
        userId: string,
        id: string,
        date?: string,
    ): Promise<IResponseReturn<HabitsDto>> {
        const habit = await this.habitsDomain.uncheck(userId, id, date);

        return { data: this.habitsUtil.mapDto(habit) };
    }
}
