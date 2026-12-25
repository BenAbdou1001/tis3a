import { Injectable } from '@nestjs/common';
import type { OnApplicationBootstrap } from '@nestjs/common';
import { FOCUS_POINTS, GOAL_MIN_LENGTH } from '@tis3a/contracts';
import { CacheService } from '@common/cache/services/cache.service';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate, localMinute } from '@common/clock/utils/clock.util';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IPrayerWeek,
    IPrayerWeekCalendar,
} from '@common/prayer/interfaces/prayer.interface';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { weekStarting } from '@common/prayer/utils/prayer.week.util';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { DaysDomain } from '@modules/days/domains/days.domain';
import type { PlansCreateRequestDto } from '@modules/plans/dtos/request/plans.create.request.dto';
import type { PlansRebalanceRequestDto } from '@modules/plans/dtos/request/plans.rebalance.request.dto';
import { PlansAlreadyExistsException } from '@modules/plans/exceptions/plans.already-exists.exception';
import { PlansGoalTooShortException } from '@modules/plans/exceptions/plans.goal-too-short.exception';
import { PlansNotFoundException } from '@modules/plans/exceptions/plans.not-found.exception';
import { PlansPointsNotNineException } from '@modules/plans/exceptions/plans.points-not-nine.exception';
import { PlansRebalanceUnchangedException } from '@modules/plans/exceptions/plans.rebalance-unchanged.exception';
import { PlansWeekInvalidException } from '@modules/plans/exceptions/plans.week-invalid.exception';
import { PlansWeekOverException } from '@modules/plans/exceptions/plans.week-over.exception';
import type {
    IPlans,
    IPlansDetail,
    IPlansSchedule,
    IPlansWeek,
    IPlansWithPoints,
} from '@modules/plans/interfaces/plans.interface';
import { PlansRepository } from '@modules/plans/repositories/plans.repository';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';

@Injectable()
export class PlansDomain implements OnApplicationBootstrap {
    constructor(
        private readonly plansRepository: PlansRepository,
        private readonly plansUtil: PlansUtil,
        private readonly areasDomain: AreasDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly usersDomain: UsersDomain,
        private readonly databaseService: DatabaseService,
        private readonly clockService: ClockService,
        private readonly prayerService: PrayerService,
        private readonly daysDomain: DaysDomain,
        private readonly cacheService: CacheService,
    ) {}

    /** The user-week holding the user's today (at `at`). */
    private currentWeek(
        timezone: string,
        settings: IPrayerWeekCalendar,
        at: Date = this.clockService.now(),
    ): IPrayerWeek {
        return this.prayerService.weekOf(localDate(at, timezone), settings);
    }

    /** Reads shared inside a `CacheService.readScope` (A6.3 TR-06): Today asks for the same plan from several domains. */
    private findPlan(userId: string, weekStart: string) {
        return this.cacheService.once(`plans:${userId}:${weekStart}`, () =>
            this.plansRepository.findOneByWeek(userId, weekStart),
        );
    }

    private findPoints(userId: string, planId: string) {
        return this.cacheService.once(`plans:points:${userId}:${planId}`, () =>
            this.plansRepository.findPoints(userId, planId),
        );
    }

    private findRebalances(userId: string, planId: string) {
        return this.cacheService.once(
            `plans:rebalances:${userId}:${planId}`,
            () => this.plansRepository.findRebalances(userId, planId),
        );
    }

    /** FR-06: the area points of the current week's plan; `undefined` without a location or a plan. */
    private async currentPoints(
        userId: string,
    ): Promise<ReadonlyMap<string, number> | undefined> {
        const { settings } = await this.usersDomain.getOneById(userId);
        if (!settings.timezone) {
            return undefined;
        }
        const plan = await this.findPlan(
            userId,
            this.currentWeek(settings.timezone, settings).start,
        );
        if (!plan) {
            return undefined;
        }
        const points = await this.findPoints(userId, plan.id);

        return new Map(points.map(point => [point.areaId, point.points]));
    }

    /** FR-05, FR-06: tasks and users read plans without importing this module (it depends on them). */
    onApplicationBootstrap(): void {
        this.tasksDomain.useAreaPoints(userId => this.currentPoints(userId));
        this.usersDomain.useLastPlannedWeek(userId =>
            this.plansRepository.findLastWeekStart(userId),
        );
    }

    /** The plan of a week without its goal tasks (three reads less than `getOne`), or `null`. */
    async getWeek(
        userId: string,
        weekStart: string,
    ): Promise<IPlansWeek | null> {
        const plan = await this.findPlan(userId, weekStart);
        if (!plan) {
            return null;
        }
        const [points, rebalances] = await Promise.all([
            this.findPoints(userId, plan.id),
            this.findRebalances(userId, plan.id),
        ]);

        return { plan, points, rebalances };
    }

    /** FR-03: the plan of a week, or `null`; reading never creates data. */
    async getOne(
        userId: string,
        weekStart: string,
    ): Promise<IPlansDetail | null> {
        const plan = await this.findPlan(userId, weekStart);
        if (!plan) {
            return null;
        }
        const [points, goalTaskIds, rebalances, { settings }] =
            await Promise.all([
                this.findPoints(userId, plan.id),
                this.plansRepository.findGoalTaskIds(userId, plan.id),
                this.findRebalances(userId, plan.id),
                this.usersDomain.getOneById(userId),
            ]);
        const tasks = await this.tasksDomain.getList(userId, {
            ids: goalTaskIds,
        });
        const goalTasks = goalTaskIds.flatMap(
            id => tasks.find(task => task.id === id) ?? [],
        );

        return {
            plan,
            points,
            goalTasks,
            rebalances,
            weeklyTargetMinutes: this.plansUtil.weekTargetMinutes(
                settings.weeklyTargetMinutes,
                weekStarting(weekStart, settings),
            ),
        };
    }

    /** A5.3: the plans of the weeks starting from `fromWeek` to `toWeek`, oldest first, with points and rebalances. */
    async getRange(
        userId: string,
        fromWeek: string,
        toWeek: string,
    ): Promise<IPlansWithPoints[]> {
        return this.plansRepository.findByWeekRange(userId, fromWeek, toWeek);
    }

    /** The start of the week after the week of `weekStart`. */
    async nextWeekStart(userId: string, weekStart: string): Promise<string> {
        const { settings } = await this.usersDomain.getOneById(userId);

        return this.prayerService.adjacentWeek(
            this.prayerService.weekOf(weekStart, settings),
            settings,
            1,
        ).start;
    }

    /** A5.3: where the user's record starts, the week of their first plan; `null` without a plan. */
    async firstWeekStart(userId: string): Promise<string | null> {
        return this.plansRepository.findFirstWeekStart(userId);
    }

    /**
     * FR-02: one transaction creates the new areas and goal tasks, flags the picked goal tasks and writes the points.
     * New goal tasks go to the area with the most points.
     */
    async create(
        userId: string,
        body: PlansCreateRequestDto,
    ): Promise<IPlansDetail> {
        await this.databaseService.withTransaction(tx =>
            this.createWithin(userId, body, tx),
        );

        return (await this.getOne(userId, body.weekStart)) as IPlansDetail;
    }

    /** `create` inside the caller's transaction (A3.3: the wrap-up creates next week's plan in its own). */
    async createWithin(
        userId: string,
        {
            weekStart,
            goalText,
            goalTaskIds,
            newGoalTasks,
            points,
            newAreas,
            scheduleMode,
        }: PlansCreateRequestDto,
        tx: IDatabaseTransactionClient,
    ): Promise<void> {
        // Code points, as the database `char_length` check counts them.
        if (Array.from(goalText).length < GOAL_MIN_LENGTH) {
            throw new PlansGoalTooShortException();
        }
        if (this.plansUtil.total([...points, ...newAreas]) !== FOCUS_POINTS) {
            throw new PlansPointsNotNineException();
        }
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);
        const current = this.currentWeek(timezone, settings);
        if (weekStart < current.start) {
            throw new PlansWeekOverException();
        }
        const next = this.prayerService.adjacentWeek(current, settings, 1);
        if (weekStart !== current.start && weekStart !== next.start) {
            throw new PlansWeekInvalidException();
        }

        const areas = await this.areasDomain.getList(userId, tx);
        if (!points.every(p => areas.some(area => area.id === p.areaId))) {
            throw new PlansNotFoundException();
        }
        const plan = await this.plansRepository.create(
            userId,
            {
                weekStart,
                goalText,
                scheduleMode,
                // The sessions are placed from this moment on.
                createdAt: this.clockService.now(),
            },
            tx,
        );
        if (!plan) {
            throw new PlansAlreadyExistsException();
        }
        const allPoints = [...points];
        for (const area of newAreas) {
            const created = await this.areasDomain.create(
                userId,
                { name: area.name },
                tx,
            );
            allPoints.push({ areaId: created.id, points: area.points });
        }
        const goalAreaId = this.plansUtil.goalAreaId(allPoints) as string;
        const newGoalTaskIds: string[] = [];
        for (const title of newGoalTasks) {
            const task = await this.tasksDomain.create(
                userId,
                { title, areaId: goalAreaId, isGoal: true, thisWeek: true },
                tx,
            );
            newGoalTaskIds.push(task.id);
        }
        await this.plansRepository.createPoints(userId, plan.id, allPoints, tx);
        for (const id of goalTaskIds) {
            await this.tasksDomain.update(
                userId,
                id,
                { isGoal: true, thisWeek: true },
                tx,
            );
        }
        await this.plansRepository.createGoalTasks(
            userId,
            plan.id,
            [...goalTaskIds, ...newGoalTaskIds],
            tx,
        );
    }

    /** The goal task ids of the week's plan, by position, or `null` without a plan. Joins `tx` when given. */
    async getGoalTaskIds(
        userId: string,
        weekStart: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<string[] | null> {
        const plan = await this.plansRepository.findOneByWeek(
            userId,
            weekStart,
            tx,
        );

        return plan
            ? this.plansRepository.findGoalTaskIds(userId, plan.id, tx)
            : null;
    }

    /**
     * A3.3 FR-03: inside the caller's transaction, locks the week's plan and marks it wrapped. Returns the plan as it
     * was (the caller refuses a second wrap-up) with its goal task ids; `plans.notFound` without a plan.
     */
    async wrap(
        userId: string,
        weekStart: string,
        tx: IDatabaseTransactionClient,
    ): Promise<{ plan: IPlans; goalTaskIds: string[] }> {
        const plan = await this.plansRepository.findOneByWeek(
            userId,
            weekStart,
            tx,
        );
        if (!plan) {
            throw new PlansNotFoundException();
        }
        await this.plansRepository.updateStatus(userId, plan.id, 'wrapped', tx);

        return {
            plan,
            goalTaskIds: await this.plansRepository.findGoalTaskIds(
                userId,
                plan.id,
                tx,
            ),
        };
    }

    /**
     * A3.2 FR-01: one transaction stores the rebalance (effective from the user's today) and replaces the plan's points.
     * Areas left out drop to 0 but stay in the plan, so earlier days keep the points they were planned with.
     */
    async rebalance(
        userId: string,
        weekStart: string,
        { points }: PlansRebalanceRequestDto,
    ): Promise<IPlansDetail> {
        if (this.plansUtil.total(points) !== FOCUS_POINTS) {
            throw new PlansPointsNotNineException();
        }
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);

        await this.databaseService.withTransaction(async tx => {
            // Locks the plan, so overlapping rebalances run one after the other.
            const plan = await this.plansRepository.findOneByWeek(
                userId,
                weekStart,
                tx,
            );
            // Read after the lock: one instant for the week check, the effective day and the history order.
            const appliedAt = this.clockService.now();
            const current = this.currentWeek(
                timezone,
                settings,
                appliedAt,
            ).start;
            if (weekStart < current) {
                throw new PlansWeekOverException();
            }
            if (weekStart !== current) {
                throw new PlansWeekInvalidException();
            }
            if (!plan) {
                throw new PlansNotFoundException();
            }
            const areas = await this.areasDomain.getList(userId, tx);
            if (!points.every(p => areas.some(area => area.id === p.areaId))) {
                throw new PlansNotFoundException();
            }
            const stored = await this.plansRepository.findPoints(
                userId,
                plan.id,
                tx,
            );
            const before = Object.fromEntries(
                stored.map(point => [point.areaId, point.points]),
            );
            const after: Record<string, number> = {
                ...Object.fromEntries(stored.map(point => [point.areaId, 0])),
                ...Object.fromEntries(
                    points.map(point => [point.areaId, point.points]),
                ),
            };
            if (
                Object.entries(after).every(
                    ([areaId, value]) => value === (before[areaId] ?? 0),
                )
            ) {
                throw new PlansRebalanceUnchangedException();
            }
            await this.plansRepository.createRebalance(
                userId,
                {
                    planId: plan.id,
                    effectiveDate: localDate(appliedAt, timezone),
                    appliedAt,
                    before,
                    after,
                },
                tx,
            );
            await this.plansRepository.deletePoints(userId, plan.id, tx);
            await this.plansRepository.createPoints(
                userId,
                plan.id,
                Object.entries(after).map(([areaId, value]) => ({
                    areaId,
                    points: value,
                })),
                tx,
            );
        });

        return (await this.getOne(userId, weekStart)) as IPlansDetail;
    }

    /** A2.4 FR-02: the days of a week with the sessions placed on each (arrange) or each area's minutes left (own). */
    async getSchedule(
        userId: string,
        weekStart: string,
    ): Promise<IPlansSchedule> {
        const plan = await this.findPlan(userId, weekStart);
        if (!plan) {
            throw new PlansNotFoundException();
        }
        const { settings } = await this.usersDomain.getOneById(userId);
        const week = weekStarting(weekStart, settings);
        const [stored, rebalances, areas, days] = await Promise.all([
            this.findPoints(userId, plan.id),
            this.findRebalances(userId, plan.id),
            this.areasDomain.getList(userId),
            this.daysDomain.rangeFor(userId, week.start, week.end),
        ]);
        // Ties keep area order; an area no longer listed goes last.
        const order = (areaId: string): number => {
            const index = areas.findIndex(area => area.id === areaId);

            return index === -1 ? areas.length : index;
        };
        const points = stored.toSorted(
            (a, b) => order(a.areaId) - order(b.areaId),
        );
        const arrange = plan.scheduleMode === 'arrange';
        const targetMinutes = this.plansUtil.weekTargetMinutes(
            settings.weeklyTargetMinutes,
            week,
        );
        const { timezone } = days[0];
        const owners = arrange
            ? this.plansUtil.arrangeWeek(
                  days,
                  points,
                  rebalances.map(
                      ({ effectiveDate, appliedAt, before, after }) => ({
                          date: effectiveDate,
                          minute: localMinute(appliedAt, timezone),
                          before,
                          after,
                      }),
                  ),
                  {
                      date: localDate(plan.createdAt, timezone),
                      minute: localMinute(plan.createdAt, timezone),
                  },
                  targetMinutes,
              )
            : [];

        return {
            plan,
            days: days.map((day, index) => ({
                day,
                owners: owners[index] ?? new Map(),
            })),
            minutesLeft: arrange
                ? null
                : this.plansUtil.minutesLeft(
                      points,
                      rebalances,
                      days.map(day => day.date),
                      targetMinutes,
                  ),
        };
    }

    /** Starting fresh: all of the user's plans; their points, goal tasks, rebalances and reviews go with them. */
    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.plansRepository.deleteAll(userId, tx);
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.plansRepository.findAllForExport(userId);
    }
}
