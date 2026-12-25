import { Injectable } from '@nestjs/common';
import { FOCUS_POINTS } from '@tis3a/contracts';
import type { Block, DayBlockDto } from '@tis3a/contracts';
import type {
    IPrayerBlock,
    IPrayerWeek,
} from '@common/prayer/interfaces/prayer.interface';
import { weekDays } from '@common/prayer/utils/prayer.week.util';
import type { PlansDto } from '@modules/plans/dtos/plans.dto';
import type { PlansScheduleDto } from '@modules/plans/dtos/plans.schedule.dto';
import type {
    IPlansDetail,
    IPlansPoints,
    IPlansRebalance,
    IPlansSchedule,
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

    /** Domain rule: a week's share of the weekly target, by its days (a short week has fewer), in 30-minute steps. */
    weekTargetMinutes(targetMinutes: number, week: IPrayerWeek): number {
        const steps =
            (targetMinutes * weekDays(week).length) / 7 / PlannedStepMinutes;

        return Math.max(1, Math.round(steps)) * PlannedStepMinutes;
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

    /**
     * Domain rule: the points in force on `date`, in the order of `points` (the stored ones, the latest after A3.2).
     * The last rebalance effective by then gives its `after`; before the first one, its `before` (the planned points).
     */
    pointsOnDay(
        points: IPlansPoints[],
        rebalances: Pick<
            IPlansRebalance,
            'effectiveDate' | 'before' | 'after'
        >[],
        date: string,
    ): IPlansPoints[] {
        const effective = rebalances.findLast(
            ({ effectiveDate }) => effectiveDate <= date,
        );
        const inForce = effective ? effective.after : rebalances[0]?.before;

        return inForce
            ? points.map(({ areaId }) => ({
                  areaId,
                  points: inForce[areaId] ?? 0,
              }))
            : points;
    }

    /**
     * Domain rule "Arrange": the day's focus blocks, longest first (ties: earlier start), each go to the area with the
     * most remaining share of the day's focus minutes; 0-point areas get none, ties keep the order of `points`.
     */
    allocateBlocks(
        blocks: IPrayerBlock[],
        points: IPlansPoints[],
    ): Map<Block, string> {
        const focus = blocks
            .filter(block => block.exists && block.type === 'focus')
            .sort(
                (a, b) =>
                    b.durationMinutes - a.durationMinutes ||
                    a.startMinute - b.startMinute,
            );
        const total = focus.reduce((sum, b) => sum + b.durationMinutes, 0);
        // Remaining share × 9 × total minutes: whole numbers, so ties compare exactly.
        const remaining = points
            .filter(point => point.points > 0)
            .map(point => ({
                areaId: point.areaId,
                left: point.points * total,
            }));
        const owners = new Map<Block, string>();
        for (const block of focus) {
            const best = remaining.reduce<
                (typeof remaining)[number] | undefined
            >(
                (top, area) => (!top || area.left > top.left ? area : top),
                undefined,
            );
            if (!best) {
                break;
            }
            best.left -= block.durationMinutes * FOCUS_POINTS;
            owners.set(block.name, best.areaId);
        }

        return owners;
    }

    /**
     * Own mode: each area's planned minutes for the week, a seventh of `plannedMinutes(pointsOnDay)` per day.
     * Logged minutes are not subtracted here: Today subtracts them for its own-mode list (A2.7, `TodayUtil.recommend`).
     */
    minutesLeft(
        points: IPlansPoints[],
        rebalances: Pick<
            IPlansRebalance,
            'effectiveDate' | 'before' | 'after'
        >[],
        dates: string[],
        targetMinutes: number,
    ): { areaId: string; minutes: number }[] {
        return points.map(({ areaId }) => ({
            areaId,
            minutes: Math.round(
                dates.reduce((sum, date) => {
                    const day = this.pointsOnDay(points, rebalances, date);
                    const areaPoints =
                        day.find(point => point.areaId === areaId)?.points ?? 0;

                    return sum + this.plannedMinutes(areaPoints, targetMinutes);
                }, 0) / dates.length,
            ),
        }));
    }

    /** `blocks` per day come mapped by the days util (a util never imports another module's util). */
    mapScheduleDto(
        { plan, days, minutesLeft }: IPlansSchedule,
        blocks: DayBlockDto[][],
    ): PlansScheduleDto {
        return {
            weekStart: plan.weekStart,
            scheduleMode: plan.scheduleMode,
            days: days.map(({ day, owners }, i) => ({
                date: day.date,
                blocks: blocks[i]
                    .filter(block => block.exists)
                    .map(({ name, start, end }) => ({
                        name,
                        start,
                        end,
                        areaId: owners.get(name) ?? null,
                    })),
            })),
            minutesLeft,
        };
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
