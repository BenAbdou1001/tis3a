import type { Block } from '@tis3a/contracts';
import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';
import type { planPointsTable } from '@modules/plans/tables/plans.plan-points.table';
import type { planRebalancesTable } from '@modules/plans/tables/plans.plan-rebalances.table';
import type { weeklyPlansTable } from '@modules/plans/tables/plans.weekly-plans.table';

export type IPlans = InferSelectModel<typeof weeklyPlansTable>;
export type IPlansRebalance = InferSelectModel<typeof planRebalancesTable>;

/** The columns a create sets (the owner is passed apart). */
export type IPlansCreate = Pick<
    InferInsertModel<typeof weeklyPlansTable>,
    'weekStart' | 'goalText' | 'scheduleMode' | 'createdAt'
>;

/** The columns a rebalance sets (the owner is passed apart). */
export type IPlansRebalanceCreate = Omit<
    InferInsertModel<typeof planRebalancesTable>,
    'id' | 'userId'
>;

/** One area's points in a plan. */
export type IPlansPoints = Pick<
    InferSelectModel<typeof planPointsTable>,
    'areaId' | 'points'
>;

/** A plan with what `pointsOnDay` reads (insights). */
export interface IPlansWithPoints {
    plan: IPlans;
    points: IPlansPoints[];
    rebalances: IPlansRebalance[];
}

/** A plan with everything GET /v1/plans/get/:weekStart shows. */
export interface IPlansDetail {
    plan: IPlans;
    points: IPlansPoints[];
    goalTasks: ITasksWithState[];
    rebalances: IPlansRebalance[];
    weeklyTargetMinutes: number;
}

/** A plan without its goal tasks: what the day reads of it. */
export type IPlansWeek = Pick<IPlansDetail, 'plan' | 'points' | 'rebalances'>;

/** A user's local date (`YYYY-MM-DD`) and minute of the day. */
export interface IPlansMoment {
    date: string;
    minute: number;
}

/** A session the plan places in a focus block: so many minutes of an area, at any time of the block. */
export interface IPlansSlot {
    areaId: string;
    minutes: number;
}

/** A week's schedule as GET /v1/plans/schedule/:weekStart shows it. */
export interface IPlansSchedule {
    plan: IPlans;
    /** Seven days from the week start; `owners` maps a focus block to its session (empty in own mode). */
    days: { day: IDay; owners: ReadonlyMap<Block, IPlansSlot> }[];
    /** Own mode only. */
    minutesLeft: { areaId: string; minutes: number }[] | null;
}
