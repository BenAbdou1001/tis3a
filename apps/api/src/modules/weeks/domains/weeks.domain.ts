import { Injectable } from '@nestjs/common';
import type { Weekday } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate, localInstant } from '@common/clock/utils/clock.util';
import { PrayerService } from '@common/prayer/services/prayer.service';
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
     * FR-02, FR-04: a past, the current or the next week; `weekStart` must be on the user's week-start day
     * (`plans.weekInvalid` otherwise, or after next week). Reading never creates data.
     */
    async getWeek(userId: string, weekStart: string): Promise<IWeeks> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);
        const weekStartDow = settings.weekStartDow as Weekday;
        const today = localDate(this.clockService.now(), timezone);
        const current = this.prayerService.weekStartOf(today, weekStartDow);
        if (
            this.prayerService.weekStartOf(weekStart, weekStartDow) !==
                weekStart ||
            weekStart > this.plansUtil.addDays(current, 7)
        ) {
            throw new PlansWeekInvalidException();
        }
        const weekEnd = this.plansUtil.addDays(weekStart, 6);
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
            weeklyTargetMinutes: settings.weeklyTargetMinutes,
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
