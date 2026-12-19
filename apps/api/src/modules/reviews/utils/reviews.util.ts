import { Injectable } from '@nestjs/common';
import type { Verdict } from '@tis3a/contracts';
import type { PlansDto } from '@modules/plans/dtos/plans.dto';
import type { ReviewsDto } from '@modules/reviews/dtos/reviews.dto';
import type { IReviewsComplete } from '@modules/reviews/interfaces/reviews.interface';

@Injectable()
export class ReviewsUtil {
    /** FR-05, domain rule: "achieved" with an open goal task, or "not" with every goal task done. */
    mismatchHint(
        verdict: Verdict,
        goalTotal: number,
        goalOpen: number,
    ): boolean {
        return (
            (verdict === 'achieved' && goalOpen > 0) ||
            (verdict === 'not' && goalTotal > 0 && goalOpen === 0)
        );
    }

    /** `nextPlan` comes mapped by the plans util (a util never imports another module's util). */
    mapDto(
        { weekStart, review, mismatchHint }: IReviewsComplete,
        nextPlan: PlansDto,
    ): ReviewsDto {
        return {
            weekStart,
            verdict: review.verdict,
            carriedTaskIds: review.carriedTaskIds,
            droppedTaskIds: review.droppedTaskIds,
            completedAt: review.completedAt.toISOString(),
            mismatchHint,
            nextPlan,
        };
    }
}
