import { Injectable } from '@nestjs/common';
import type { TodayDto } from '@tis3a/contracts';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';
import { DaysUtil } from '@modules/days/utils/days.util';
import { HabitsUtil } from '@modules/habits/utils/habits.util';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';
import { TodayDomain } from '@modules/today/domains/today.domain';
import { TodayUtil } from '@modules/today/utils/today.util';

@Injectable()
export class TodayHttpService {
    constructor(
        private readonly todayDomain: TodayDomain,
        private readonly todayUtil: TodayUtil,
        private readonly daysUtil: DaysUtil,
        private readonly daypartsUtil: DaypartsUtil,
        private readonly sessionsUtil: SessionsUtil,
        private readonly tasksUtil: TasksUtil,
        private readonly habitsUtil: HabitsUtil,
    ) {}

    async get(userId: string): Promise<IResponseReturn<TodayDto>> {
        const today = await this.todayDomain.getToday(userId);
        const { recommendation, timer, nowHabit } = today;
        const task =
            recommendation?.mode === 'arrange' ? recommendation.task : null;
        const day = this.daysUtil.mapDto(today.day);

        return {
            data: this.todayUtil.mapDto(today, {
                prayers: day.prayers,
                blocks: this.daypartsUtil.mapBlocks(
                    day.blocks,
                    today.schedule?.owners,
                    today.divisions,
                ),
                timer: timer
                    ? this.sessionsUtil.mapTimerDto(timer, today.at)
                    : null,
                sessionsToday: today.sessionsToday.map(session =>
                    this.sessionsUtil.mapDto(session),
                ),
                task: task ? this.tasksUtil.mapDto(task) : null,
                habits: today.habits.map(habit =>
                    this.habitsUtil.mapDto(habit),
                ),
                nowHabit: nowHabit ? this.habitsUtil.mapDto(nowHabit) : null,
            }),
        };
    }
}
