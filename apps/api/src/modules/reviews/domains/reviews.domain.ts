import type { IDatabaseTableRows } from '@common/database/interfaces/database.interface';
import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@common/database/services/database.service';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansWeekInvalidException } from '@modules/plans/exceptions/plans.week-invalid.exception';
import type { IPlansDetail } from '@modules/plans/interfaces/plans.interface';
import type { ReviewsCompleteRequestDto } from '@modules/reviews/dtos/request/reviews.complete.request.dto';
import { ReviewsAlreadyCompletedException } from '@modules/reviews/exceptions/reviews.already-completed.exception';
import { ReviewsCarryInvalidException } from '@modules/reviews/exceptions/reviews.carry-invalid.exception';
import type {
    IReviews,
    IReviewsComplete,
} from '@modules/reviews/interfaces/reviews.interface';
import { ReviewsRepository } from '@modules/reviews/repositories/reviews.repository';
import { ReviewsUtil } from '@modules/reviews/utils/reviews.util';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';

@Injectable()
export class ReviewsDomain {
    constructor(
        private readonly reviewsRepository: ReviewsRepository,
        private readonly reviewsUtil: ReviewsUtil,
        private readonly plansDomain: PlansDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly databaseService: DatabaseService,
    ) {}

    /**
     * FR-03, FR-04: one transaction saves the review, wraps the plan, keeps `thisWeek` on the carried tasks, clears it
     * (and the goal flag) on the other open this-week tasks, clears the goal flag on open goal tasks that are not next
     * week's goals, and creates next week's plan unless it already exists. Allowed on any day of the week (planning early,
     * US-10.5), once per week.
     */
    async complete(
        userId: string,
        weekStart: string,
        { verdict, carryTaskIds, nextPlan }: ReviewsCompleteRequestDto,
    ): Promise<IReviewsComplete> {
        if (
            nextPlan.weekStart !==
            (await this.plansDomain.nextPlannableWeekStart(userId, weekStart))
        ) {
            throw new PlansWeekInvalidException();
        }
        const result = await this.databaseService.withTransaction(async tx => {
            // Locks the plan, so a second completion waits and then sees it wrapped.
            const { plan, goalTaskIds } = await this.plansDomain.wrap(
                userId,
                weekStart,
                tx,
            );
            if (plan.status === 'wrapped') {
                throw new ReviewsAlreadyCompletedException();
            }
            const open = await this.tasksDomain.getList(
                userId,
                { open: true },
                tx,
            );
            const weekTaskIds = open
                .filter(task => task.thisWeek)
                .map(task => task.id);
            if (!carryTaskIds.every(id => weekTaskIds.includes(id))) {
                throw new ReviewsCarryInvalidException();
            }
            // Planned early (US-10.5): an existing next plan is kept and `nextPlan` is not used.
            const existingGoalIds = await this.plansDomain.getGoalTaskIds(
                userId,
                nextPlan.weekStart,
                tx,
            );
            const nextGoalIds = existingGoalIds ?? nextPlan.goalTaskIds;
            // A goal task of next week stays in the week too.
            const droppedTaskIds = weekTaskIds.filter(
                id => !carryTaskIds.includes(id) && !nextGoalIds.includes(id),
            );
            const review = await this.reviewsRepository.create(
                userId,
                {
                    planId: plan.id,
                    verdict,
                    carriedTaskIds: carryTaskIds,
                    droppedTaskIds,
                },
                tx,
            );
            if (!review) {
                throw new ReviewsAlreadyCompletedException();
            }
            // Dropped tasks leave the week; open goal tasks that are not next week's goals stop being goals.
            for (const id of droppedTaskIds) {
                await this.tasksDomain.update(
                    userId,
                    id,
                    { thisWeek: false, isGoal: false },
                    tx,
                );
            }
            const staleGoalIds = goalTaskIds.filter(
                id =>
                    open.some(task => task.id === id) &&
                    !droppedTaskIds.includes(id) &&
                    !nextGoalIds.includes(id),
            );
            for (const id of staleGoalIds) {
                await this.tasksDomain.update(
                    userId,
                    id,
                    { isGoal: false },
                    tx,
                );
            }
            if (!existingGoalIds) {
                await this.plansDomain.createWithin(userId, nextPlan, tx);
            }

            return {
                review,
                mismatchHint: this.reviewsUtil.mismatchHint(
                    verdict,
                    goalTaskIds.length,
                    goalTaskIds.filter(id => open.some(task => task.id === id))
                        .length,
                ),
            };
        });

        return {
            weekStart,
            ...result,
            nextPlan: (await this.plansDomain.getOne(
                userId,
                nextPlan.weekStart,
            )) as IPlansDetail,
        };
    }

    /** The verdict of each given plan that was reviewed (insights). */
    async getVerdicts(
        userId: string,
        planIds: string[],
    ): Promise<Pick<IReviews, 'planId' | 'verdict'>[]> {
        return this.reviewsRepository.findVerdicts(userId, planIds);
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.reviewsRepository.findAllForExport(userId);
    }
}
