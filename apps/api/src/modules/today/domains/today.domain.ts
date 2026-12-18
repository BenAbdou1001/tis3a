import { Injectable } from '@nestjs/common';
import type { Weekday } from '@tis3a/contracts';
import { CacheService } from '@common/cache/services/cache.service';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate, localMinute } from '@common/clock/utils/clock.util';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { whereIsNow } from '@common/prayer/utils/prayer.blocks.util';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import {
    TodayCacheKey,
    TodayCacheSeconds,
} from '@modules/today/constants/today.constant';
import type {
    IToday,
    ITodaySnapshot,
} from '@modules/today/interfaces/today.interface';
import { TodayUtil } from '@modules/today/utils/today.util';
import { UsersDomain } from '@modules/users/domains/users.domain';

/** Composes days, plans, sessions and tasks into Today. Reads only, no storage. */
@Injectable()
export class TodayDomain {
    constructor(
        private readonly todayUtil: TodayUtil,
        private readonly usersDomain: UsersDomain,
        private readonly daysDomain: DaysDomain,
        private readonly plansDomain: PlansDomain,
        private readonly plansUtil: PlansUtil,
        private readonly sessionsDomain: SessionsDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly prayerService: PrayerService,
        private readonly clockService: ClockService,
        private readonly cacheService: CacheService,
    ) {}

    /** Everything of today but the clock. */
    private async snapshot(userId: string, at: Date): Promise<ITodaySnapshot> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);
        const date = localDate(at, timezone);
        const weekStart = this.prayerService.weekStartOf(
            date,
            settings.weekStartDow as Weekday,
        );
        const [plan, weekSessions, timer, openTasks] = await Promise.all([
            this.plansDomain.getOne(userId, weekStart),
            this.sessionsDomain.getList(userId, weekStart, date),
            this.sessionsDomain.getTimer(userId),
            this.tasksDomain.getList(userId, { open: true }),
        ]);
        const schedule = plan
            ? await this.plansDomain.getSchedule(userId, weekStart)
            : null;
        const scheduled = schedule?.days.find(({ day }) => day.date === date);

        return {
            timezone,
            weeklyTargetMinutes: settings.weeklyTargetMinutes,
            day: scheduled?.day ?? (await this.daysDomain.dayFor(userId, date)),
            plan,
            schedule:
                plan && schedule
                    ? {
                          mode: plan.plan.scheduleMode,
                          owners: scheduled?.owners ?? new Map(),
                          plannedMinutes: schedule.minutesLeft ?? [],
                      }
                    : null,
            points: plan
                ? this.plansUtil.pointsOnDay(plan.points, plan.rebalances, date)
                : [],
            weekSessions,
            timer,
            openTasks,
        };
    }

    /**
     * FR-02, FR-03: the cached snapshot (30 s, cleared by any write of the user, rebuilt on a new local day) plus what
     * depends on the clock: where now falls and the recommendation (FR-07).
     */
    async getToday(userId: string): Promise<IToday> {
        const at = this.clockService.now();
        let snapshot = this.cacheService.get<ITodaySnapshot>(
            userId,
            TodayCacheKey,
        );
        if (
            !snapshot ||
            snapshot.day.date !== localDate(at, snapshot.timezone)
        ) {
            const generation = this.cacheService.generation(userId);
            snapshot = await this.snapshot(userId, at);
            this.cacheService.set(
                userId,
                TodayCacheKey,
                snapshot,
                TodayCacheSeconds,
                generation,
            );
        }
        const { day, schedule, timezone } = snapshot;
        const now = whereIsNow(
            day.blocks,
            day.times.minutes,
            localMinute(at, timezone),
        );

        return {
            ...snapshot,
            at,
            now,
            sessionsToday: snapshot.weekSessions.filter(
                session => session.localDate === day.date,
            ),
            recommendation: schedule
                ? this.todayUtil.recommend(
                      now.kind === 'block' ? now.block : null,
                      schedule,
                      snapshot.openTasks,
                      snapshot.points,
                      this.todayUtil.minutesByArea(snapshot.weekSessions),
                  )
                : null,
        };
    }
}
