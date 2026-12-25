import { Injectable } from '@nestjs/common';
import { FOCUS_POINTS } from '@tis3a/contracts';
import type { Block, DayBlockDto } from '@tis3a/contracts';
import type { IPrayerWeek } from '@common/prayer/interfaces/prayer.interface';
import { weekDays } from '@common/prayer/utils/prayer.week.util';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { PlansDto } from '@modules/plans/dtos/plans.dto';
import type { PlansScheduleDto } from '@modules/plans/dtos/plans.schedule.dto';
import type {
    IPlansDetail,
    IPlansMoment,
    IPlansPoints,
    IPlansRebalance,
    IPlansSchedule,
    IPlansSlot,
} from '@modules/plans/interfaces/plans.interface';
import type { TasksDto } from '@modules/tasks/dtos/tasks.dto';

const DayMs = 86_400_000;
const DayMinutes = 1440;
const PlannedStepMinutes = 30;
const SessionMinutes = 90;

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
     * Domain rule "Arrange", one placing: sessions until each area has its `hours` (multiples of 30 minutes), one per
     * block, in the free `minutes` of the blocks of each day (in day order). The next session goes to the day with the
     * least so far, in its longest free block, for the area with the most left, one not on that day yet if possible.
     * Sessions are 90 minutes at most, longer only when the week would not hold the hours.
     */
    placeSessions(
        days: { block: Block; minutes: number }[][],
        hours: IPlansSlot[],
    ): Map<Block, IPlansSlot>[] {
        const free = days.map(blocks =>
            blocks
                .map(({ block, minutes }) => ({
                    block,
                    minutes:
                        Math.floor(minutes / PlannedStepMinutes) *
                        PlannedStepMinutes,
                }))
                .filter(({ minutes }) => minutes > 0)
                // Stable: equal lengths keep the day's order.
                .toSorted((a, b) => b.minutes - a.minutes),
        );
        const longest = Math.max(
            0,
            ...free.flat().map(({ minutes }) => minutes),
        );
        for (let limit = SessionMinutes; ; limit += PlannedStepMinutes) {
            const left = hours.map(area => ({ ...area }));
            const placed = free.map(() => new Map<Block, IPlansSlot>());
            const load = (day: number): number =>
                [...placed[day].values()].reduce(
                    (sum, s) => sum + s.minutes,
                    0,
                );
            for (;;) {
                const waiting = left.filter(({ minutes }) => minutes > 0);
                const [day] = [...free.keys()]
                    .filter(index => placed[index].size < free[index].length)
                    .toSorted((a, b) => load(a) - load(b));
                if (waiting.length === 0 || day === undefined) {
                    break;
                }
                const isThere = (areaId: string): number =>
                    Number(
                        [...placed[day].values()].some(
                            slot => slot.areaId === areaId,
                        ),
                    );
                const [area] = waiting.toSorted(
                    (a, b) =>
                        isThere(a.areaId) - isThere(b.areaId) ||
                        b.minutes - a.minutes,
                );
                const slot = free[day][placed[day].size];
                const minutes = Math.min(limit, area.minutes, slot.minutes);
                placed[day].set(slot.block, { areaId: area.areaId, minutes });
                area.minutes -= minutes;
            }
            if (limit >= longest || left.every(({ minutes }) => minutes <= 0)) {
                return placed;
            }
        }
    }

    /**
     * Domain rule "Arrange" over a week: the first placing starts when the plan was made (`madeAt`), and each rebalance
     * places again what was still ahead of it, so the week adds up to the hours shown for each area.
     */
    arrangeWeek(
        days: Pick<IDay, 'date' | 'blocks'>[],
        points: IPlansPoints[],
        rebalances: (Pick<IPlansRebalance, 'before' | 'after'> &
            IPlansMoment)[],
        madeAt: IPlansMoment,
        targetMinutes: number,
    ): Map<Block, IPlansSlot>[] {
        const dates = days.map(({ date }) => date);
        const byArea = (record: Record<string, number>): IPlansPoints[] =>
            points.map(({ areaId }) => ({
                areaId,
                points: record[areaId] ?? 0,
            }));
        const first = rebalances[0] ? byArea(rebalances[0].before) : points;
        const placings = [
            { from: madeAt, points: first },
            ...rebalances.map(rebalance => ({
                from: rebalance,
                points: byArea(rebalance.after),
            })),
        ];

        return placings.reduce(
            (placed, { from, points: inForce }, index) => {
                const begun = (date: string): number => {
                    if (date === from.date) {
                        return from.minute;
                    }

                    return date < from.date ? DayMinutes : 0;
                };
                const kept = days.map(
                    ({ date, blocks }, day) =>
                        new Map(
                            blocks.flatMap(({ name, endMinute }) => {
                                const slot = placed[day].get(name);

                                return slot && endMinute <= begun(date)
                                    ? [[name, slot] as const]
                                    : [];
                            }),
                        ),
                );
                const done = (areaId: string): number =>
                    kept
                        .flatMap(slots => [...slots.values()])
                        .filter(slot => slot.areaId === areaId)
                        .reduce((sum, { minutes }) => sum + minutes, 0);
                const hours = this.minutesLeft(
                    first,
                    rebalances
                        .slice(0, index)
                        .map(({ date, before, after }) => ({
                            effectiveDate: date,
                            before,
                            after,
                        })),
                    dates,
                    targetMinutes,
                ).map(({ areaId, minutes }) => ({
                    areaId,
                    minutes: inForce.some(
                        area => area.areaId === areaId && area.points > 0,
                    )
                        ? Math.round(
                              (minutes - done(areaId)) / PlannedStepMinutes,
                          ) * PlannedStepMinutes
                        : 0,
                }));
                const added = this.placeSessions(
                    days.map(({ date, blocks }) =>
                        blocks
                            .filter(
                                block => block.exists && block.type === 'focus',
                            )
                            .map(({ name, startMinute, endMinute }) => ({
                                block: name,
                                minutes:
                                    endMinute -
                                    Math.max(startMinute, begun(date)),
                            })),
                    ),
                    hours,
                );

                return kept.map(
                    (slots, day) => new Map([...slots, ...added[day]]),
                );
            },
            days.map(() => new Map<Block, IPlansSlot>()),
        );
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
                        areaId: owners.get(name)?.areaId ?? null,
                        plannedMinutes: owners.get(name)?.minutes ?? null,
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
