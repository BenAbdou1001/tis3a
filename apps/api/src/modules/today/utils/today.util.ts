import { Injectable } from '@nestjs/common';
import type {
    DayDto,
    DaypartsDto,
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

    /** One area to work on, with its next task and its points today; `null` without an area. */
    recommendArea(
        areaId: string | null | undefined,
        /** The area's next task (`TasksUtil.nextTask`; a util never imports another module's util). */
        nextTask: (areaId: string) => ITasksWithState | null,
        points: IPlansPoints[],
    ): ITodayRecommendation | null {
        return areaId
            ? {
                  mode: 'arrange',
                  areaId,
                  task: nextTask(areaId),
                  reason: {
                      areaId,
                      points:
                          points.find(point => point.areaId === areaId)
                              ?.points ?? 0,
                  },
              }
            : null;
    }

    /**
     * FR-05: for the focus block holding now. Arrange: the block's area and its next task. Own: the areas with points,
     * most minutes left (`plannedMinutes − done`, at least 0) first, ties in plan order. `null` outside a focus block.
     */
    recommend(
        nowBlock: IPrayerBlock | null,
        schedule: ITodaySchedule,
        nextTask: (areaId: string) => ITasksWithState | null,
        points: IPlansPoints[],
        weekMinutesByArea: ITodayMinutes,
    ): ITodayRecommendation | null {
        if (nowBlock?.type !== 'focus') {
            return null;
        }
        if (schedule.mode === 'arrange') {
            return this.recommendArea(
                schedule.owners.get(nowBlock.name),
                nextTask,
                points,
            );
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
            divisions: DaypartsDto[];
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
            blocks: mapped.day.blocks.map(block => {
                const division = mapped.divisions.find(
                    candidate => candidate.block === block.name,
                );

                return {
                    ...block,
                    areaId: schedule?.owners.get(block.name) ?? null,
                    division: division
                        ? { start: division.start, parts: division.parts }
                        : null,
                };
            }),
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
