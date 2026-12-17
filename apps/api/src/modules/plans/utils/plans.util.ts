import { Injectable } from '@nestjs/common';
import { FOCUS_POINTS } from '@tis3a/contracts';
import type { PlansDto } from '@modules/plans/dtos/plans.dto';
import type {
    IPlansDetail,
    IPlansPoints,
} from '@modules/plans/interfaces/plans.interface';
import type { TasksDto } from '@modules/tasks/dtos/tasks.dto';

const DayMs = 86_400_000;
const PlannedStepMinutes = 30;

@Injectable()
export class PlansUtil {
    /** FR-04, domain rule: `points ÷ 9 × target`, rounded to the nearest 30 minutes. */
    plannedMinutes(points: number, targetMinutes: number): number {
        return (
            Math.round(
                (points / FOCUS_POINTS) * (targetMinutes / PlannedStepMinutes),
            ) * PlannedStepMinutes
        );
    }

    /** `date` (`YYYY-MM-DD`) moved by whole days; UTC arithmetic, so no daylight-saving shift. */
    addDays(date: string, days: number): string {
        return new Date(Date.parse(date) + days * DayMs)
            .toISOString()
            .slice(0, 10);
    }

    total(points: Pick<IPlansPoints, 'points'>[]): number {
        return points.reduce((sum, point) => sum + point.points, 0);
    }

    /** The area new goal tasks go to: the most points, the first listed on a tie. */
    goalAreaId(points: IPlansPoints[]): string | undefined {
        return points.reduce<IPlansPoints | undefined>(
            (best, point) =>
                !best || point.points > best.points ? point : best,
            undefined,
        )?.areaId;
    }

    /** `goalTasks` come mapped by the tasks util (a util never imports another module's util). */
    mapDto(
        { plan, points, rebalances, weeklyTargetMinutes }: IPlansDetail,
        goalTasks: TasksDto[],
    ): PlansDto {
        return {
            weekStart: plan.weekStart,
            goalText: plan.goalText,
            goalTasks,
            points: points.map(({ areaId, points: areaPoints }) => ({
                areaId,
                points: areaPoints,
                plannedMinutes: this.plannedMinutes(
                    areaPoints,
                    weeklyTargetMinutes,
                ),
            })),
            scheduleMode: plan.scheduleMode,
            status: plan.status,
            rebalances: rebalances.map(rebalance => ({
                effectiveDate: rebalance.effectiveDate,
                appliedAt: rebalance.appliedAt.toISOString(),
                before: rebalance.before,
                after: rebalance.after,
            })),
        };
    }
}
