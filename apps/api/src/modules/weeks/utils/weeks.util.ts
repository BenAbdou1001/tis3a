import { Injectable } from '@nestjs/common';
import type {
    DayDto,
    PlanDto,
    SessionDto,
    TaskDto,
    WeekDto,
} from '@tis3a/contracts';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';
import type { IWeeks } from '@modules/weeks/interfaces/weeks.interface';

const DayMinutes = 1440;
const HourMinutes = 60;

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
            days: DayDto[];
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
        // The week's tasks are open or done during the week, so any done one was completed this week.
        const doneTasks = mapped.tasks.filter(task => task.doneAt !== null);
        const unplannedAreaIds = [
            ...new Set(doneTasks.map(task => task.areaId)),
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
                    tasks: doneTasks.filter(task => task.areaId === areaId),
                })),
            ],
            days: mapped.days.map(day => ({
                date: day.date,
                prayers: day.prayers,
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
}
