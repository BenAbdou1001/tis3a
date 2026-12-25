import { Injectable } from '@nestjs/common';
import type { ShareFormat } from '@tis3a/contracts';
import { CacheService } from '@common/cache/services/cache.service';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate, localInstant } from '@common/clock/utils/clock.util';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { calendarOf } from '@common/prayer/utils/prayer.week.util';
import { ClosesDomain } from '@modules/closes/domains/closes.domain';
import { ClosesShareDomain } from '@modules/closes/domains/closes.share.domain';
import { ClosesNotFoundException } from '@modules/closes/exceptions/closes.not-found.exception';
import type { IClosesShare } from '@modules/closes/interfaces/closes.interface';
import { ClosesUtil } from '@modules/closes/utils/closes.util';
import { DaypartsDomain } from '@modules/dayparts/domains/dayparts.domain';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansNotFoundException } from '@modules/plans/exceptions/plans.not-found.exception';
import { PlansWeekInvalidException } from '@modules/plans/exceptions/plans.week-invalid.exception';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';
import type {
    IWeeks,
    IWeeksRecap,
} from '@modules/weeks/interfaces/weeks.interface';
import { WeeksUtil } from '@modules/weeks/utils/weeks.util';

const DayMinutes = 1440;

/** Composes users, days, plans, divided blocks, sessions, tasks, habits and closes into the Week page and the wrap-up recap. Reads only, no storage. */
@Injectable()
export class WeeksDomain {
    constructor(
        private readonly usersDomain: UsersDomain,
        private readonly daysDomain: DaysDomain,
        private readonly plansDomain: PlansDomain,
        private readonly plansUtil: PlansUtil,
        private readonly daypartsDomain: DaypartsDomain,
        private readonly sessionsDomain: SessionsDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly habitsDomain: HabitsDomain,
        private readonly closesDomain: ClosesDomain,
        private readonly closesShareDomain: ClosesShareDomain,
        private readonly closesUtil: ClosesUtil,
        private readonly weeksUtil: WeeksUtil,
        private readonly prayerService: PrayerService,
        private readonly clockService: ClockService,
        private readonly cacheService: CacheService,
    ) {}

    private async read(userId: string, weekStart: string): Promise<IWeeks> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);
        const today = localDate(this.clockService.now(), timezone);
        const current = this.prayerService.weekOf(today, settings).start;
        const week = this.prayerService.weekOf(weekStart, settings);
        const next = this.prayerService.adjacentWeek(
            this.prayerService.weekOf(today, settings),
            settings,
            1,
        );
        if (week.start !== weekStart || weekStart > next.start) {
            throw new PlansWeekInvalidException();
        }
        const weekEnd = week.end;
        const weeklyTargetMinutes = this.plansUtil.weekTargetMinutes(
            settings.weeklyTargetMinutes,
            week,
        );
        const [plan, sessions, days, divisions, tasks] = await Promise.all([
            this.plansDomain.getOne(userId, weekStart),
            this.sessionsDomain.getList(userId, weekStart, weekEnd),
            this.daysDomain.rangeFor(userId, weekStart, weekEnd),
            this.daypartsDomain.getByRange(userId, weekStart, weekEnd),
            this.tasksDomain.getList(userId, {
                openOrDoneBetween: [
                    localInstant(weekStart, 0, timezone),
                    localInstant(weekEnd, 1440, timezone),
                ],
            }),
        ]);
        const schedule = plan
            ? await this.plansDomain.getSchedule(userId, weekStart)
            : null;

        const isCurrent = weekStart === current;
        const linked = new Set(plan?.goalTasks.map(task => task.id));

        return {
            weekStart,
            today,
            isCurrent,
            isPast: weekStart < current,
            weeklyTargetMinutes,
            plan: plan && {
                ...plan,
                // A task marked "goal" after the plan was made counts too; a wrap-up clears the marks for the next week.
                goalTasks: [
                    ...plan.goalTasks,
                    ...tasks.filter(
                        task =>
                            isCurrent && task.isGoal && !linked.has(task.id),
                    ),
                ],
            },
            plannedMinutes: plan
                ? this.plansUtil.minutesLeft(
                      plan.points,
                      plan.rebalances,
                      days.map(day => day.date),
                      weeklyTargetMinutes,
                  )
                : [],
            sessions,
            days,
            owners: new Map(
                schedule?.days.map(({ day, owners }) => [day.date, owners]),
            ),
            divisions,
            tasks,
        };
    }

    /**
     * FR-02, FR-04: a past, the current or the next week; `weekStart` must start a user-week (A1.8 FR-04: a short week
     * is one too), `plans.weekInvalid` otherwise or after the next week. Reading never creates data.
     */
    async getWeek(userId: string, weekStart: string): Promise<IWeeks> {
        return this.cacheService.readScope(() => this.read(userId, weekStart));
    }

    /** A3.3 FR-01: the week as the wrap-up recap reads it; `plans.notFound` without a plan. */
    async getRecap(userId: string, weekStart: string): Promise<IWeeksRecap> {
        const week = await this.getWeek(userId, weekStart);
        const { plan, days, sessions, today } = week;
        if (!plan) {
            throw new PlansNotFoundException();
        }
        const [{ settings }, records, notes] = await Promise.all([
            this.usersDomain.getOneById(userId),
            this.habitsDomain.getRecords(userId),
            this.closesDomain.getNotes(
                userId,
                weekStart,
                days.at(-1)?.date ?? weekStart,
            ),
        ]);
        // The habits as they stood at the end of the week, or stand today.
        const day = days.findLast(({ date }) => date <= today);

        return {
            ...week,
            plan,
            notes: new Map(
                notes.map(({ localDate, note }) => [localDate, note]),
            ),
            best: sessions.length
                ? this.closesUtil.bestPrayer(sessions, days)
                : null,
            habit: day
                ? this.weeksUtil.keptHabit(
                      this.habitsDomain.listAt(records, {
                          day,
                          minute: DayMinutes,
                          calendar: calendarOf(settings),
                      }),
                  )
                : null,
        };
    }

    /** The share image of a planned week with sessions; `closes.notFound` without any. */
    async share(
        userId: string,
        weekStart: string,
        format: ShareFormat,
    ): Promise<IClosesShare> {
        const { plan, days, sessions } = await this.getWeek(userId, weekStart);
        const weekEnd = days.at(-1)?.date;
        if (!plan || !weekEnd || sessions.length === 0) {
            throw new ClosesNotFoundException();
        }

        return this.closesShareDomain.share(
            userId,
            { weekStart, weekEnd },
            format,
        );
    }
}
