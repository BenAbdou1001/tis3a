import { Injectable } from '@nestjs/common';
import { and, asc, between, desc, eq, inArray, sql } from 'drizzle-orm';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IPlans,
    IPlansCreate,
    IPlansPoints,
    IPlansRebalance,
    IPlansRebalanceCreate,
    IPlansWithPoints,
} from '@modules/plans/interfaces/plans.interface';
import type { IPlansRepository } from '@modules/plans/interfaces/plans.repository.interface';
import { planGoalTasksTable } from '@modules/plans/tables/plans.plan-goal-tasks.table';
import { planPointsTable } from '@modules/plans/tables/plans.plan-points.table';
import { planRebalancesTable } from '@modules/plans/tables/plans.plan-rebalances.table';
import { weeklyPlansTable } from '@modules/plans/tables/plans.weekly-plans.table';

@Injectable()
export class PlansRepository implements IPlansRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findOneByWeek(
        userId: string,
        weekStart: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IPlans | null> {
        const query = (tx ?? this.databaseService.client)
            .select()
            .from(weeklyPlansTable)
            .where(
                and(
                    eq(weeklyPlansTable.userId, userId),
                    eq(weeklyPlansTable.weekStart, weekStart),
                ),
            )
            .limit(1);
        // In a transaction the row stays locked until it ends.
        const rows = await (tx ? query.for('update') : query);

        return rows[0] ?? null;
    }

    async exists(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<boolean> {
        const rows = await (tx ?? this.databaseService.client)
            .select({ id: weeklyPlansTable.id })
            .from(weeklyPlansTable)
            .where(eq(weeklyPlansTable.userId, userId))
            .limit(1);

        return rows.length > 0;
    }

    async findPoints(
        userId: string,
        planId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IPlansPoints[]> {
        return (tx ?? this.databaseService.client)
            .select({
                areaId: planPointsTable.areaId,
                points: planPointsTable.points,
            })
            .from(planPointsTable)
            .where(
                and(
                    eq(planPointsTable.userId, userId),
                    eq(planPointsTable.planId, planId),
                ),
            );
    }

    async findGoalTaskIds(
        userId: string,
        planId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<string[]> {
        const rows = await (tx ?? this.databaseService.client)
            .select({ taskId: planGoalTasksTable.taskId })
            .from(planGoalTasksTable)
            .where(
                and(
                    eq(planGoalTasksTable.userId, userId),
                    eq(planGoalTasksTable.planId, planId),
                ),
            )
            .orderBy(asc(planGoalTasksTable.position));

        return rows.map(({ taskId }) => taskId);
    }

    async findRebalances(
        userId: string,
        planId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IPlansRebalance[]> {
        return (tx ?? this.databaseService.client)
            .select()
            .from(planRebalancesTable)
            .where(
                and(
                    eq(planRebalancesTable.userId, userId),
                    eq(planRebalancesTable.planId, planId),
                ),
            )
            .orderBy(asc(planRebalancesTable.appliedAt));
    }

    async findByWeekRange(
        userId: string,
        from: string,
        to: string,
    ): Promise<IPlansWithPoints[]> {
        const db = this.databaseService.client;
        const plans = await db
            .select()
            .from(weeklyPlansTable)
            .where(
                and(
                    eq(weeklyPlansTable.userId, userId),
                    between(weeklyPlansTable.weekStart, from, to),
                ),
            )
            .orderBy(asc(weeklyPlansTable.weekStart));
        if (plans.length === 0) {
            return [];
        }
        const ids = plans.map(plan => plan.id);
        const [points, rebalances] = await Promise.all([
            db
                .select({
                    planId: planPointsTable.planId,
                    areaId: planPointsTable.areaId,
                    points: planPointsTable.points,
                })
                .from(planPointsTable)
                .where(
                    and(
                        eq(planPointsTable.userId, userId),
                        inArray(planPointsTable.planId, ids),
                    ),
                ),
            db
                .select()
                .from(planRebalancesTable)
                .where(
                    and(
                        eq(planRebalancesTable.userId, userId),
                        inArray(planRebalancesTable.planId, ids),
                    ),
                )
                .orderBy(asc(planRebalancesTable.appliedAt)),
        ]);

        return plans.map(plan => ({
            plan,
            points: points
                .filter(point => point.planId === plan.id)
                .map(({ areaId, points: areaPoints }) => ({
                    areaId,
                    points: areaPoints,
                })),
            rebalances: rebalances.filter(
                rebalance => rebalance.planId === plan.id,
            ),
        }));
    }

    async findFirstWeekStart(userId: string): Promise<string | null> {
        const rows = await this.databaseService.client
            .select({ weekStart: weeklyPlansTable.weekStart })
            .from(weeklyPlansTable)
            .where(eq(weeklyPlansTable.userId, userId))
            .orderBy(asc(weeklyPlansTable.weekStart))
            .limit(1);

        return rows[0]?.weekStart ?? null;
    }

    async findLastWeekStart(userId: string): Promise<string | null> {
        const rows = await this.databaseService.client
            .select({ weekStart: weeklyPlansTable.weekStart })
            .from(weeklyPlansTable)
            .where(eq(weeklyPlansTable.userId, userId))
            .orderBy(desc(weeklyPlansTable.weekStart))
            .limit(1);

        return rows[0]?.weekStart ?? null;
    }

    async create(
        userId: string,
        values: IPlansCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IPlans | null> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(weeklyPlansTable)
            .values({ ...values, userId })
            .onConflictDoNothing()
            .returning();

        return rows[0] ?? null;
    }

    async updateStatus(
        userId: string,
        planId: string,
        status: IPlans['status'],
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .update(weeklyPlansTable)
            .set({ status, updatedAt: sql`now()` })
            .where(
                and(
                    eq(weeklyPlansTable.userId, userId),
                    eq(weeklyPlansTable.id, planId),
                ),
            );
    }

    async createPoints(
        userId: string,
        planId: string,
        points: IPlansPoints[],
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .insert(planPointsTable)
            .values(points.map(point => ({ ...point, planId, userId })));
    }

    async deletePoints(
        userId: string,
        planId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .delete(planPointsTable)
            .where(
                and(
                    eq(planPointsTable.userId, userId),
                    eq(planPointsTable.planId, planId),
                ),
            );
    }

    async createRebalance(
        userId: string,
        values: IPlansRebalanceCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .insert(planRebalancesTable)
            .values({ ...values, userId });
    }

    async createGoalTasks(
        userId: string,
        planId: string,
        taskIds: string[],
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        if (taskIds.length === 0) {
            return;
        }
        await (tx ?? this.databaseService.client)
            .insert(planGoalTasksTable)
            .values(
                taskIds.map((taskId, position) => ({
                    planId,
                    taskId,
                    userId,
                    position,
                })),
            );
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            weekly_plans: await db
                .select()
                .from(weeklyPlansTable)
                .where(eq(weeklyPlansTable.userId, userId)),
            plan_points: await db
                .select()
                .from(planPointsTable)
                .where(eq(planPointsTable.userId, userId)),
            plan_goal_tasks: await db
                .select()
                .from(planGoalTasksTable)
                .where(eq(planGoalTasksTable.userId, userId)),
            plan_rebalances: await db
                .select()
                .from(planRebalancesTable)
                .where(eq(planRebalancesTable.userId, userId)),
        };
    }
}
