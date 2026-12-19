import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { IPlansDetail } from '@modules/plans/interfaces/plans.interface';
import type { weeklyReviewsTable } from '@modules/reviews/tables/reviews.weekly-reviews.table';

export type IReviews = InferSelectModel<typeof weeklyReviewsTable>;

/** The columns a create sets (the owner is passed apart). */
export type IReviewsCreate = Omit<
    InferInsertModel<typeof weeklyReviewsTable>,
    'userId' | 'completedAt'
>;

/** A completed wrap-up as POST /v1/reviews/complete/:weekStart returns it. */
export interface IReviewsComplete {
    weekStart: string;
    review: IReviews;
    mismatchHint: boolean;
    nextPlan: IPlansDetail;
}
