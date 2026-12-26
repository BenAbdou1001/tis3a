import { Injectable } from '@nestjs/common';
import type { ShareDto, WeekDto, WeekRecapDto } from '@tis3a/contracts';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import type { ClosesShareRequestDto } from '@modules/closes/dtos/request/closes.share.request.dto';
import { ClosesUtil } from '@modules/closes/utils/closes.util';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';
import { DaysUtil } from '@modules/days/utils/days.util';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';
import { WeeksDomain } from '@modules/weeks/domains/weeks.domain';
import { WeeksUtil } from '@modules/weeks/utils/weeks.util';

@Injectable()
export class WeeksHttpService {
    constructor(
        private readonly weeksDomain: WeeksDomain,
        private readonly weeksUtil: WeeksUtil,
        private readonly daysUtil: DaysUtil,
        private readonly daypartsUtil: DaypartsUtil,
        private readonly plansUtil: PlansUtil,
        private readonly sessionsUtil: SessionsUtil,
        private readonly tasksUtil: TasksUtil,
        private readonly closesUtil: ClosesUtil,
    ) {}

    async get(
        userId: string,
        weekStart: string,
    ): Promise<IResponseReturn<WeekDto>> {
        const week = await this.weeksDomain.getWeek(userId, weekStart);
        const { plan } = week;

        return {
            data: this.weeksUtil.mapDto(week, {
                plan: plan
                    ? this.plansUtil.mapDto(
                          plan,
                          plan.goalTasks.map(task =>
                              this.tasksUtil.mapDto(task),
                          ),
                      )
                    : null,
                days: week.days.map(day => {
                    const { date, prayers, blocks } = this.daysUtil.mapDto(day);

                    return {
                        date,
                        prayers,
                        blocks: this.daypartsUtil.mapBlocks(
                            blocks,
                            week.owners.get(date),
                            week.divisions.filter(
                                division => division.localDate === date,
                            ),
                        ),
                    };
                }),
                sessions: week.sessions.map(session =>
                    this.sessionsUtil.mapDto(session),
                ),
                tasks: week.tasks.map(task => this.tasksUtil.mapDto(task)),
            }),
        };
    }

    async getRecap(
        userId: string,
        weekStart: string,
    ): Promise<IResponseReturn<WeekRecapDto>> {
        const week = await this.weeksDomain.getRecap(userId, weekStart);

        return {
            data: this.weeksUtil.mapRecapDto(
                week,
                week.tasks.map(task => this.tasksUtil.mapDto(task)),
            ),
        };
    }

    async share(
        userId: string,
        weekStart: string,
        { format }: ClosesShareRequestDto,
    ): Promise<IResponseReturn<ShareDto>> {
        return {
            data: this.closesUtil.mapShareDto(
                await this.weeksDomain.share(userId, weekStart, format),
            ),
        };
    }
}
