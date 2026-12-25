import { Injectable } from '@nestjs/common';
import type { IPrayerWeekCalendar } from '@common/prayer/interfaces/prayer.interface';
import {
    calendarOf,
    weekDays,
    weekStarting,
} from '@common/prayer/utils/prayer.week.util';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate } from '@common/clock/utils/clock.util';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { ClosesDomain } from '@modules/closes/domains/closes.domain';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { InsightsRangeTooLongException } from '@modules/insights/exceptions/insights.range-too-long.exception';
import type {
    IInsightsGoal,
    IInsightsSource,
} from '@modules/insights/interfaces/insights.interface';
import { InsightsUtil } from '@modules/insights/utils/insights.util';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import type { IPlansWithPoints } from '@modules/plans/interfaces/plans.interface';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { ReviewsDomain } from '@modules/reviews/domains/reviews.domain';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';

const WeekDays = 7;
const OtherGoalsMax = 3;

/** Composes users, areas, days, plans, sessions, habits, tasks, closes and reviews into the Insights page. Reads only, no storage. */
@Injectable()
export class InsightsDomain {
    constructor(
        private readonly usersDomain: UsersDomain,
        private readonly daysDomain: DaysDomain,
        private readonly plansDomain: PlansDomain,
        private readonly plansUtil: PlansUtil,
        private readonly sessionsDomain: SessionsDomain,
        private readonly habitsDomain: HabitsDomain,
        private readonly areasDomain: AreasDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly closesDomain: ClosesDomain,
        private readonly reviewsDomain: ReviewsDomain,
        private readonly insightsUtil: InsightsUtil,
        private readonly clockService: ClockService,
    ) {}

    /**
     * Domain rule: for each date with a plan, an equal share (by the days of its week) of the planned minutes of the
     * points in force that day (`pointsOnDay`), summed per area and rounded once.
     */
    private planned(
        plans: IPlansWithPoints[],
        dates: string[],
        settings: IPrayerWeekCalendar & { weeklyTargetMinutes: number },
    ): Pick<IInsightsSource, 'planDates' | 'plannedMinutes'> {
        const totals = new Map<string, number>();
        const weeks = plans.map(source => {
            const week = weekStarting(source.plan.weekStart, settings);

            return {
                ...source,
                week,
                days: weekDays(week).length,
                targetMinutes: this.plansUtil.weekTargetMinutes(
                    settings.weeklyTargetMinutes,
                    week,
                ),
            };
        });
        const planDates = dates.filter(date => {
            // The latest one: a short week can be followed by the next plan within 7 days.
            const planned = weeks.findLast(
                ({ week }) => week.start <= date && date <= week.end,
            );
            if (!planned) {
                return false;
            }
            for (const { areaId, points } of this.plansUtil.pointsOnDay(
                planned.points,
                planned.rebalances,
                date,
            )) {
                totals.set(
                    areaId,
                    (totals.get(areaId) ?? 0) +
                        this.plansUtil.plannedMinutes(
                            points,
                            planned.targetMinutes,
                        ) /
                            planned.days,
                );
            }

            return true;
        });

        return {
            planDates,
            plannedMinutes: [...totals].map(([areaId, minutes]) => ({
                areaId,
                minutes: Math.round(minutes),
            })),
        };
    }

    /** The latest achieved goal of the plans with its tasks, then the newest other reviewed weeks. */
    private async goals(
        userId: string,
        plans: IPlansWithPoints[],
        calendar: IPrayerWeekCalendar,
    ): Promise<IInsightsGoal[]> {
        if (plans.length === 0) {
            return [];
        }
        const verdicts = new Map(
            (
                await this.reviewsDomain.getVerdicts(
                    userId,
                    plans.map(({ plan }) => plan.id),
                )
            ).map(review => [review.planId, review.verdict]),
        );
        const reviewed = plans
            .flatMap(({ plan: { id, weekStart, goalText } }) => {
                const verdict = verdicts.get(id);

                return verdict
                    ? [
                          {
                              weekStart,
                              weekEnd: weekStarting(weekStart, calendar).end,
                              goalText,
                              verdict,
                              taskIds: [],
                          },
                      ]
                    : [];
            })
            .reverse();
        const achieved = reviewed.find(goal => goal.verdict === 'achieved');
        if (!achieved) {
            return [];
        }

        return [
            {
                ...achieved,
                taskIds:
                    (await this.plansDomain.getGoalTaskIds(
                        userId,
                        achieved.weekStart,
                    )) ?? [],
            },
            ...reviewed
                .filter(goal => goal !== achieved)
                .slice(0, OtherGoalsMax),
        ];
    }

    /**
     * A5.3 FR-02: a period's figures, from `from` to `to` (≤ 366 days, `insights.rangeTooLong` otherwise). The previous
     * period's sessions come only when both periods are fully on record: from the week of the user's first plan on.
     */
    async getInsights(
        userId: string,
        from: string,
        to: string,
    ): Promise<IInsightsSource> {
        if (this.insightsUtil.rangeTooLong(from, to)) {
            throw new InsightsRangeTooLongException();
        }
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);
        const today = localDate(this.clockService.now(), timezone);
        const end = to < today ? to : today;
        const previous = this.insightsUtil.previousRange(from, to, today);
        const [firstWeek, plans, habits, areas, tasks, notes] =
            await Promise.all([
                this.plansDomain.firstWeekStart(userId),
                this.plansDomain.getRange(
                    userId,
                    this.insightsUtil.addDays(from, 1 - WeekDays),
                    end,
                ),
                this.habitsDomain.getRecords(userId),
                this.areasDomain.getAll(userId),
                this.tasksDomain.getList(userId, {}),
                this.closesDomain.getNotes(userId, from, end),
            ]);
        const comparable =
            previous !== null &&
            firstWeek !== null &&
            firstWeek <= previous.from;
        const all = await this.sessionsDomain.getList(
            userId,
            comparable ? previous.from : from,
            end,
        );
        const sessions = all.filter(session => session.localDate >= from);
        const [days, goals] = await Promise.all([
            this.daysDomain.daysFor(userId, [
                ...new Set(sessions.map(session => session.localDate)),
            ]),
            this.goals(userId, plans, settings),
        ]);

        return {
            from,
            to,
            today,
            firstWeekStart: firstWeek,
            timezone,
            calendar: calendarOf(settings),
            sessions,
            previousSessions: comparable
                ? all.filter(session => session.localDate <= previous.to)
                : null,
            days,
            ...this.planned(
                plans,
                this.insightsUtil.datesBetween(from, end),
                settings,
            ),
            habits,
            areas,
            tasks,
            notes,
            goals,
        };
    }
}
