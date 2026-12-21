import { Injectable } from '@nestjs/common';
import { calendarOf } from '@common/prayer/utils/prayer.week.util';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate } from '@common/clock/utils/clock.util';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { InsightsRangeTooLongException } from '@modules/insights/exceptions/insights.range-too-long.exception';
import type { IInsightsSource } from '@modules/insights/interfaces/insights.interface';
import { InsightsUtil } from '@modules/insights/utils/insights.util';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import type { IPlansWithPoints } from '@modules/plans/interfaces/plans.interface';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';

const WeekDays = 7;

/** Composes users, areas, days, plans, sessions and habits into the Insights page. Reads only, no storage. */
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
        private readonly insightsUtil: InsightsUtil,
        private readonly clockService: ClockService,
    ) {}

    /**
     * Domain rule: for each date with a plan, a seventh of the planned minutes of the points in force that day
     * (`pointsOnDay`), summed per area and rounded once.
     */
    private planned(
        plans: IPlansWithPoints[],
        dates: string[],
        targetMinutes: number,
    ): Pick<IInsightsSource, 'planDates' | 'plannedMinutes'> {
        const totals = new Map<string, number>();
        const planDates = dates.filter(date => {
            const week = plans.find(
                ({ plan }) =>
                    plan.weekStart <= date &&
                    date <= this.insightsUtil.addDays(plan.weekStart, 6),
            );
            if (!week) {
                return false;
            }
            for (const { areaId, points } of this.plansUtil.pointsOnDay(
                week.points,
                week.rebalances,
                date,
            )) {
                totals.set(
                    areaId,
                    (totals.get(areaId) ?? 0) +
                        this.plansUtil.plannedMinutes(points, targetMinutes) /
                            WeekDays,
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
        const [firstWeek, plans, habits, areas] = await Promise.all([
            this.plansDomain.firstWeekStart(userId),
            this.plansDomain.getRange(
                userId,
                this.insightsUtil.addDays(from, 1 - WeekDays),
                end,
            ),
            this.habitsDomain.getRecords(userId),
            this.areasDomain.getAll(userId),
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
        const days = await this.daysDomain.daysFor(userId, [
            ...new Set(sessions.map(session => session.localDate)),
        ]);

        return {
            from,
            to,
            today,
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
                settings.weeklyTargetMinutes,
            ),
            habits,
            areas,
        };
    }
}
