import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type {
    IReviews,
    IReviewsCreate,
} from '@modules/reviews/interfaces/reviews.interface';

export interface IReviewsRepository {
    /** `null` when the plan already has a review. */
    create(
        userId: string,
        values: IReviewsCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IReviews | null>;
    /** The verdicts of the given plans that have a review. */
    findVerdicts(
        userId: string,
        planIds: string[],
    ): Promise<Pick<IReviews, 'planId' | 'verdict'>[]>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
