import { Injectable } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate, localInstant } from '@common/clock/utils/clock.util';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { weekDays } from '@common/prayer/utils/prayer.week.util';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansNotFoundException } from '@modules/plans/exceptions/plans.not-found.exception';
import { PlansWeekInvalidException } from '@modules/plans/exceptions/plans.week-invalid.exception';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { IWeeks } from '@modules/weeks/interfaces/weeks.interface';
import { UsersDomain } from '@modules/users/domains/users.domain';

/** Composes users, days, plans, sessions and tasks into the Week page. Reads only, no storage. */
@Injectable()
export class WeeksDomain {
    constructor(
        private readonly usersDomain: UsersDomain,
        private readonly daysDomain: DaysDomain,
        private readonly plansDomain: PlansDomain,
        private readonly plansUtil: PlansUtil,
        private readonly sessionsDomain: SessionsDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly prayerService: PrayerService,
        private readonly clockService: ClockService,
    ) {}

    /**
     * FR-02, FR-04: a past, the current or the next plannable week; `weekStart` must start a user-week (A1.8 FR-04:
     * the short week before a week-start change is one too), `plans.weekInvalid` otherwise or after the next
     * plannable week. Reading never creates data.
     */
    async getWeek(userId: string, weekStart: string): Promise<IWeeks> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);
        const today = localDate(this.clockService.now(), timezone);
        const current = this.prayerService.weekOf(today, settings).start;
        const week = this.prayerService.weekOf(weekStart, settings);
        const next = this.prayerService.adjacentPlannableWeek(
            this.prayerService.weekOf(today, settings),
            settings,
            1,
        );
        if (week.start !== weekStart || weekStart > next.start) {
            throw new PlansWeekInvalidException();
        }
        const weekEnd = week.end;
        const length = weekDays(week).length;
        const [plan, sessions, days, tasks] = await Promise.all([
            this.plansDomain.getOne(userId, weekStart),
            this.sessionsDomain.getList(userId, weekStart, weekEnd),
            this.daysDomain.rangeFor(userId, weekStart, weekEnd),
            this.tasksDomain.getList(userId, {
                openOrDoneBetween: [
                    localInstant(weekStart, 0, timezone),
                    localInstant(weekEnd, 1440, timezone),
                ],
            }),
        ]);

        return {
            weekStart,
            today,
            isCurrent: weekStart === current,
            isPast: weekStart < current,
            // The short week gets its share of the weekly target.
            weeklyTargetMinutes: Math.round(
                (settings.weeklyTargetMinutes * length) / 7,
            ),
            plan,
            plannedMinutes: plan
                ? this.plansUtil.minutesLeft(
                      plan.points,
                      plan.rebalances,
                      days.map(day => day.date),
                      settings.weeklyTargetMinutes,
                  )
                : [],
            sessions,
            days,
            tasks,
        };
    }

    /** A3.3 FR-01: the week as the wrap-up recap reads it; `plans.notFound` without a plan. */
    async getRecap(userId: string, weekStart: string): Promise<IWeeks> {
        const week = await this.getWeek(userId, weekStart);
        if (!week.plan) {
            throw new PlansNotFoundException();
        }

        return week;
    }
}
