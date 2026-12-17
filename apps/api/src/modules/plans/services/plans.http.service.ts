import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import type { PlansDto } from '@modules/plans/dtos/plans.dto';
import type { PlansCreateRequestDto } from '@modules/plans/dtos/request/plans.create.request.dto';
import type { IPlansDetail } from '@modules/plans/interfaces/plans.interface';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

@Injectable()
export class PlansHttpService {
    constructor(
        private readonly plansDomain: PlansDomain,
        private readonly plansUtil: PlansUtil,
        private readonly tasksUtil: TasksUtil,
    ) {}

    private mapDto(plan: IPlansDetail): PlansDto {
        return this.plansUtil.mapDto(
            plan,
            plan.goalTasks.map(task => this.tasksUtil.mapDto(task)),
        );
    }

    async getOne(
        userId: string,
        weekStart: string,
    ): Promise<IResponseReturn<PlansDto | null>> {
        const plan = await this.plansDomain.getOne(userId, weekStart);

        return { data: plan && this.mapDto(plan) };
    }

    async create(
        userId: string,
        body: PlansCreateRequestDto,
    ): Promise<IResponseReturn<PlansDto>> {
        const plan = await this.plansDomain.create(userId, body);

        return { data: this.mapDto(plan) };
    }
}
