import { Injectable } from '@nestjs/common';
import type {
    DayDto,
    HabitDto,
    SessionDto,
    TaskDto,
    TimerDto,
    TodayDto,
} from '@tis3a/contracts';
import type { IPrayerBlock } from '@common/prayer/interfaces/prayer.interface';
import type { IPlansPoints } from '@modules/plans/interfaces/plans.interface';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';
import type {
    IToday,
    ITodayMinutes,
    ITodayRecommendation,
    ITodaySchedule,
} from '@modules/today/interfaces/today.interface';

@Injectable()
export class TodayUtil {
    /** Logged minutes per area. */
    minutesByArea(sessions: ISessionsDetail[]): Map<string, number> {
        const minutes = new Map<string, number>();
        for (const { areaId, minutes: logged } of sessions) {
            minutes.set(areaId, (minutes.get(areaId) ?? 0) + logged);
        }

        return minutes;
    }

    /** Domain rule "next task": open tasks of the area, goal tasks first, then the oldest `thisWeek` task. */
    nextTask(areaId: string, tasks: ITasksWithState[]): ITasksWithState | null {
        return (
            tasks
                .filter(
                    task =>
                        task.areaId === areaId &&
                        task.doneAt === null &&
                        (task.isGoal || task.thisWeek),
                )
                .toSorted(
                    (a, b) =>
                        Number(b.isGoal) - Number(a.isGoal) ||
                        a.createdAt.getTime() - b.createdAt.getTime(),
                )[0] ?? null
        );
    }

    /**
     * FR-05: for the focus block holding now. Arrange: the block's area and its next task. Own: the areas with points,
     * most minutes left (`plannedMinutes − done`, at least 0) first, ties in plan order. `null` outside a focus block.
     */
    recommend(
        nowBlock: IPrayerBlock | null,
        schedule: ITodaySchedule,
        tasks: ITasksWithState[],
        points: IPlansPoints[],
        weekMinutesByArea: ITodayMinutes,
    ): ITodayRecommendation | null {
        if (nowBlock?.type !== 'focus') {
            return null;
        }
        const pointsOf = (areaId: string): number =>
            points.find(point => point.areaId === areaId)?.points ?? 0;
        if (schedule.mode === 'arrange') {
            const areaId = schedule.owners.get(nowBlock.name);

            return areaId
                ? {
                      mode: 'arrange',
                      areaId,
                      task: this.nextTask(areaId, tasks),
                      reason: { areaId, points: pointsOf(areaId) },
                  }
                : null;
        }
        const planned = (areaId: string): number =>
            schedule.plannedMinutes.find(entry => entry.areaId === areaId)
                ?.minutes ?? 0;

        return {
            mode: 'own',
            areas: points
                .filter(point => point.points > 0)
                .map(({ areaId, points: areaPoints }) => ({
                    areaId,
                    points: areaPoints,
                    minutesLeft: Math.max(
                        0,
                        planned(areaId) - (weekMinutesByArea.get(areaId) ?? 0),
                    ),
                }))
                .toSorted((a, b) => b.minutesLeft - a.minutesLeft),
        };
    }

    /** The other modules' parts come mapped by their utils (a util never imports another module's util). */
    mapDto(
        today: IToday,
        mapped: {
            day: DayDto;
            timer: TimerDto | null;
            sessionsToday: SessionDto[];
            task: TaskDto | null;
            habits: HabitDto[];
            nowHabit: HabitDto | null;
        },
    ): TodayDto {
        const { now, plan, schedule, recommendation, sessionsToday } = today;
        const todayByArea = [...this.minutesByArea(sessionsToday)]
            .map(([areaId, minutes]) => ({ areaId, minutes }))
            .toSorted((a, b) => b.minutes - a.minutes);
        const sum = (sessions: ISessionsDetail[]): number =>
            sessions.reduce((total, session) => total + session.minutes, 0);

        return {
            date: today.day.date,
            serverNow: today.at.toISOString(),
            prayers: mapped.day.prayers,
            blocks: mapped.day.blocks.map(block => ({
                ...block,
                areaId: schedule?.owners.get(block.name) ?? null,
            })),
            now: {
                kind: now.kind,
                block: now.kind === 'block' ? now.block.name : null,
                prayer: now.kind === 'prayer' ? now.prayer : null,
                nextPrayer: now.nextPrayer?.prayer ?? null,
                minutesToNextPrayer: now.minutesToNextPrayer,
                habit: mapped.nowHabit,
            },
            timer: mapped.timer,
            plan: plan
                ? {
                      goalText: plan.plan.goalText,
                      goalProgress: {
                          done: plan.goalTasks.filter(
                              task => task.doneAt !== null,
                          ).length,
                          total: plan.goalTasks.length,
                      },
                      weekMinutes: sum(today.weekSessions),
                      targetMinutes: today.weeklyTargetMinutes,
                      todayMinutes: sum(sessionsToday),
                      todayByArea,
                  }
                : null,
            sessionsToday: mapped.sessionsToday,
            recommendation:
                recommendation?.mode === 'arrange'
                    ? {
                          ...recommendation,
                          task: mapped.task,
                      }
                    : recommendation,
            habits: mapped.habits,
        };
    }
}
