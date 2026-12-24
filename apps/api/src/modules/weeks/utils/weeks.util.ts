import { Injectable } from '@nestjs/common';
import type {
    DayPrayerDto,
    PlanDto,
    SessionDto,
    TaskDto,
    TodayBlockDto,
    WeekDto,
    WeekRecapAreaDto,
    WeekRecapDto,
} from '@tis3a/contracts';
import { FOCUS_POINTS } from '@tis3a/contracts';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';
import type { IWeeks } from '@modules/weeks/interfaces/weeks.interface';

const DayMinutes = 1440;
const HourMinutes = 60;
const Percent = 100;

@Injectable()
export class WeeksUtil {
    /** Domain rule: an active day is an elapsed day (up to today) with at least one session. */
    activeDays(
        sessions: Pick<ISessionsDetail, 'localDate'>[],
        today: string,
    ): number {
        return new Set(
            sessions
                .map(session => session.localDate)
                .filter(date => date <= today),
        ).size;
    }

    /** FR-02: the earliest Fajr of the week minus an hour, floored to the hour, never before midnight. */
    gridStartMinute(days: Pick<IDay, 'times'>[]): number {
        const fajr = Math.min(...days.map(day => day.times.minutes.fajr));

        return Math.max(
            0,
            Math.floor((fajr - HourMinutes) / HourMinutes) * HourMinutes,
        );
    }

    /** The other modules' parts come mapped by their utils (a util never imports another module's util). */
    mapDto(
        week: IWeeks,
        mapped: {
            plan: PlanDto | null;
            days: {
                date: string;
                prayers: DayPrayerDto[];
                blocks: TodayBlockDto[];
            }[];
            sessions: SessionDto[];
            tasks: TaskDto[];
        },
    ): WeekDto {
        const { plan, sessions, today } = week;
        const sum = (list: { minutes: number }[]): number =>
            list.reduce((total, session) => total + session.minutes, 0);
        const logged = (areaId: string): number =>
            sum(sessions.filter(session => session.areaId === areaId));
        const planPoints = plan?.points ?? [];
        const unplannedAreaIds = [
            ...new Set([
                ...sessions.map(session => session.areaId),
                // The week's tasks are open or done during the week, so any done one was completed this week.
                ...mapped.tasks
                    .filter(task => task.doneAt !== null)
                    .map(task => task.areaId),
            ]),
        ].filter(areaId => !planPoints.some(point => point.areaId === areaId));
        const openGoalAreas = new Set(
            plan?.goalTasks
                .filter(task => task.doneAt === null)
                .map(task => task.areaId),
        );

        return {
            weekStart: week.weekStart,
            isCurrent: week.isCurrent,
            isPast: week.isPast,
            plan: mapped.plan,
            targetMinutes: week.weeklyTargetMinutes,
            loggedMinutes: sum(sessions),
            sessionsCount: sessions.length,
            activeDays: this.activeDays(sessions, today),
            elapsedDays: week.days.filter(day => day.date <= today).length,
            areas: [
                ...planPoints.map(({ areaId, points }) => ({
                    areaId,
                    points,
                    plannedMinutes:
                        week.plannedMinutes.find(
                            entry => entry.areaId === areaId,
                        )?.minutes ?? 0,
                    loggedMinutes: logged(areaId),
                    expanded: openGoalAreas.has(areaId),
                    tasks: mapped.tasks.filter(task => task.areaId === areaId),
                })),
                ...unplannedAreaIds.map(areaId => ({
                    areaId,
                    points: 0,
                    plannedMinutes: 0,
                    loggedMinutes: logged(areaId),
                    expanded: false,
                    tasks: mapped.tasks.filter(task => task.areaId === areaId),
                })),
            ],
            days: mapped.days.map(day => ({
                date: day.date,
                prayers: day.prayers,
                blocks: day.blocks,
                sessions: mapped.sessions.filter(
                    session => session.date === day.date,
                ),
            })),
            gridRange: {
                startMinute: this.gridStartMinute(week.days),
                endMinute: DayMinutes,
            },
        };
    }

    /**
     * A3.3 FR-01: plan areas, then areas outside the plan with logged time; whole percentages, `gap` = actual − planned,
     * largest |gap| first (ties keep that order). Without logged time every actual percentage is 0.
     */
    recapAreas(
        points: { areaId: string; points: number }[],
        plannedMinutes: { areaId: string; minutes: number }[],
        sessions: Pick<ISessionsDetail, 'areaId' | 'minutes'>[],
    ): WeekRecapAreaDto[] {
        const total = sessions.reduce((sum, s) => sum + s.minutes, 0);
        const logged = (areaId: string): number =>
            sessions
                .filter(session => session.areaId === areaId)
                .reduce((sum, session) => sum + session.minutes, 0);
        const outside = [...new Set(sessions.map(s => s.areaId))].filter(
            areaId => !points.some(point => point.areaId === areaId),
        );

        return [...points, ...outside.map(areaId => ({ areaId, points: 0 }))]
            .map(({ areaId, points: areaPoints }) => {
                const loggedMinutes = logged(areaId);
                const plannedPct = Math.round(
                    (areaPoints / FOCUS_POINTS) * Percent,
                );
                const actualPct =
                    total > 0
                        ? Math.round((loggedMinutes / total) * Percent)
                        : 0;

                return {
                    areaId,
                    points: areaPoints,
                    plannedMinutes:
                        plannedMinutes.find(entry => entry.areaId === areaId)
                            ?.minutes ?? 0,
                    loggedMinutes,
                    plannedPct,
                    actualPct,
                    gap: actualPct - plannedPct,
                };
            })
            .toSorted((a, b) => Math.abs(b.gap) - Math.abs(a.gap));
    }

    /** `tasks` come mapped by the tasks util (a util never imports another module's util). Needs a plan. */
    mapRecapDto(week: IWeeks, tasks: TaskDto[]): WeekRecapDto {
        const plan = week.plan as NonNullable<IWeeks['plan']>;
        const areas = this.recapAreas(
            plan.points,
            week.plannedMinutes,
            week.sessions,
        );
        const open = tasks.filter(
            task => task.thisWeek && task.doneAt === null,
        );
        const areaIds = [
            ...new Set([
                ...plan.points.map(point => point.areaId),
                ...open.map(task => task.areaId),
            ]),
        ];

        return {
            weekStart: week.weekStart,
            goal: {
                goalText: plan.plan.goalText,
                doneCount: plan.goalTasks.filter(task => task.doneAt !== null)
                    .length,
                totalCount: plan.goalTasks.length,
            },
            areas,
            carryOver: areaIds
                .map(areaId => ({
                    areaId,
                    tasks: open.filter(task => task.areaId === areaId),
                }))
                .filter(group => group.tasks.length > 0),
        };
    }
}
