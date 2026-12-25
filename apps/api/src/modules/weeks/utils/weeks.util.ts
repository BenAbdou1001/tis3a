import { Injectable } from '@nestjs/common';
import type {
    DayPrayerDto,
    HabitWeekState,
    PlanDto,
    SessionDto,
    TaskDto,
    TodayBlockDto,
    WeekDto,
    WeekRecapAreaDto,
    WeekRecapDto,
} from '@tis3a/contracts';
import type { IHabitsItem } from '@modules/habits/interfaces/habits.interface';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';
import type {
    IWeeks,
    IWeeksRecap,
} from '@modules/weeks/interfaces/weeks.interface';

@Injectable()
export class WeeksUtil {
    /** The minutes of each area, in the order the areas first appear. */
    private byArea(
        sessions: Pick<ISessionsDetail, 'areaId' | 'minutes'>[],
    ): { areaId: string; minutes: number }[] {
        const totals = new Map<string, number>();
        for (const { areaId, minutes } of sessions) {
            totals.set(areaId, (totals.get(areaId) ?? 0) + minutes);
        }

        return [...totals].map(([areaId, minutes]) => ({ areaId, minutes }));
    }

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
            activeDays: this.activeDays(sessions, today),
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
        };
    }

    /** A3.3 FR-01: plan areas in plan order, then areas outside the plan with logged time. */
    recapAreas(
        points: { areaId: string; points: number }[],
        plannedMinutes: { areaId: string; minutes: number }[],
        sessions: Pick<ISessionsDetail, 'areaId' | 'minutes'>[],
    ): WeekRecapAreaDto[] {
        const logged = this.byArea(sessions);
        const outside = logged.filter(
            ({ areaId }) => !points.some(point => point.areaId === areaId),
        );

        return [
            ...points,
            ...outside.map(({ areaId }) => ({ areaId, points: 0 })),
        ].map(area => ({
            areaId: area.areaId,
            points: area.points,
            plannedMinutes:
                plannedMinutes.find(({ areaId }) => areaId === area.areaId)
                    ?.minutes ?? 0,
            loggedMinutes:
                logged.find(({ areaId }) => areaId === area.areaId)?.minutes ??
                0,
        }));
    }

    /** The habit done on the largest part of its days this week, then on the most days; a day still open is not counted. */
    keptHabit(
        habits: Pick<IHabitsItem, 'name' | 'week'>[],
    ): WeekRecapDto['habit'] {
        return habits
            .map(({ name, week }) => {
                const count = (...states: HabitWeekState[]): number =>
                    week.filter(({ state }) => states.includes(state)).length;
                const done = count('done', 'late');

                return { name, done, total: done + count('missed', 'rest') };
            })
            .filter(({ done }) => done > 0)
            .reduce<WeekRecapDto['habit']>(
                (best, habit) =>
                    !best ||
                    habit.done * best.total > best.done * habit.total ||
                    (habit.done * best.total === best.done * habit.total &&
                        habit.done > best.done)
                        ? habit
                        : best,
                null,
            );
    }

    /** `tasks` come mapped by the tasks util (a util never imports another module's util). */
    mapRecapDto(week: IWeeksRecap, tasks: TaskDto[]): WeekRecapDto {
        const { plan, sessions, notes } = week;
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
            areas: this.recapAreas(plan.points, week.plannedMinutes, sessions),
            days: week.days.map(({ date }) => ({
                date,
                note: notes.get(date) ?? null,
                areas: this.byArea(
                    sessions.filter(({ localDate }) => localDate === date),
                ),
            })),
            best: week.best,
            habit: week.habit,
            carryOver: areaIds
                .map(areaId => ({
                    areaId,
                    tasks: open.filter(task => task.areaId === areaId),
                }))
                .filter(group => group.tasks.length > 0),
        };
    }
}
