import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';
import type { planPointsTable } from '@modules/plans/tables/plans.plan-points.table';
import type { planRebalancesTable } from '@modules/plans/tables/plans.plan-rebalances.table';
import type { weeklyPlansTable } from '@modules/plans/tables/plans.weekly-plans.table';

export type IPlans = InferSelectModel<typeof weeklyPlansTable>;
export type IPlansRebalance = InferSelectModel<typeof planRebalancesTable>;

/** The columns a create sets (the owner is passed apart). */
export type IPlansCreate = Pick<
    InferInsertModel<typeof weeklyPlansTable>,
    'weekStart' | 'goalText' | 'scheduleMode'
>;

/** One area's points in a plan. */
export type IPlansPoints = Pick<
    InferSelectModel<typeof planPointsTable>,
    'areaId' | 'points'
>;

/** A plan with everything GET /v1/plans/get/:weekStart shows. */
export interface IPlansDetail {
    plan: IPlans;
    points: IPlansPoints[];
    goalTasks: ITasksWithState[];
    rebalances: IPlansRebalance[];
    weeklyTargetMinutes: number;
}
