import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type {
    IPlans,
    IPlansCreate,
    IPlansPoints,
    IPlansRebalance,
    IPlansRebalanceCreate,
    IPlansWithPoints,
} from '@modules/plans/interfaces/plans.interface';

export interface IPlansRepository {
    /** Locks the row (`FOR UPDATE`) when run in a transaction. */
    findOneByWeek(
        userId: string,
        weekStart: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IPlans | null>;
    findPoints(
        userId: string,
        planId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IPlansPoints[]>;
    /** Goal task ids by position. */
    findGoalTaskIds(
        userId: string,
        planId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<string[]>;
    /** Oldest first. */
    findRebalances(
        userId: string,
        planId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IPlansRebalance[]>;
    /** The plans whose week starts from `from` to `to`, oldest first, each with its points and rebalances. */
    findByWeekRange(
        userId: string,
        from: string,
        to: string,
    ): Promise<IPlansWithPoints[]>;
    /** The week start of the user's first plan, or `null`. */
    findFirstWeekStart(userId: string): Promise<string | null>;
    /** The week start of the user's latest plan, or `null`. */
    findLastWeekStart(userId: string): Promise<string | null>;
    /** `null` when the week already has a plan. */
    create(
        userId: string,
        values: IPlansCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IPlans | null>;
    updateStatus(
        userId: string,
        planId: string,
        status: IPlans['status'],
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    createPoints(
        userId: string,
        planId: string,
        points: IPlansPoints[],
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    deletePoints(
        userId: string,
        planId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    createRebalance(
        userId: string,
        values: IPlansRebalanceCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    /** Positions follow the order of `taskIds`. */
    createGoalTasks(
        userId: string,
        planId: string,
        taskIds: string[],
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    /** Deletes all of the user's plans; their points, goal tasks, rebalances and reviews go with them. */
    deleteAll(userId: string, tx?: IDatabaseTransactionClient): Promise<void>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
