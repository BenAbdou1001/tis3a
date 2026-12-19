import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { ReviewsDomain } from '@modules/reviews/domains/reviews.domain';
import type { ReviewsDto } from '@modules/reviews/dtos/reviews.dto';
import type { ReviewsCompleteRequestDto } from '@modules/reviews/dtos/request/reviews.complete.request.dto';
import { ReviewsUtil } from '@modules/reviews/utils/reviews.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

@Injectable()
export class ReviewsHttpService {
    constructor(
        private readonly reviewsDomain: ReviewsDomain,
        private readonly reviewsUtil: ReviewsUtil,
        private readonly plansUtil: PlansUtil,
        private readonly tasksUtil: TasksUtil,
    ) {}

    async complete(
        userId: string,
        weekStart: string,
        body: ReviewsCompleteRequestDto,
    ): Promise<IResponseReturn<ReviewsDto>> {
        const completed = await this.reviewsDomain.complete(
            userId,
            weekStart,
            body,
        );
        const { nextPlan } = completed;

        return {
            data: this.reviewsUtil.mapDto(
                completed,
                this.plansUtil.mapDto(
                    nextPlan,
                    nextPlan.goalTasks.map(task => this.tasksUtil.mapDto(task)),
                ),
            ),
        };
    }
}
