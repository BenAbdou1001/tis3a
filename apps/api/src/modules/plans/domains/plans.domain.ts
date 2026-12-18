import { Injectable } from '@nestjs/common';
import type { OnApplicationBootstrap } from '@nestjs/common';
import { FOCUS_POINTS, GOAL_MIN_LENGTH } from '@tis3a/contracts';
import type { Weekday } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate } from '@common/clock/utils/clock.util';
import { DatabaseService } from '@common/database/services/database.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { DaysDomain } from '@modules/days/domains/days.domain';
import type { PlansCreateRequestDto } from '@modules/plans/dtos/request/plans.create.request.dto';
import { PlansAlreadyExistsException } from '@modules/plans/exceptions/plans.already-exists.exception';
import { PlansGoalTooShortException } from '@modules/plans/exceptions/plans.goal-too-short.exception';
import { PlansNotFoundException } from '@modules/plans/exceptions/plans.not-found.exception';
import { PlansPointsNotNineException } from '@modules/plans/exceptions/plans.points-not-nine.exception';
import { PlansWeekInvalidException } from '@modules/plans/exceptions/plans.week-invalid.exception';
import { PlansWeekOverException } from '@modules/plans/exceptions/plans.week-over.exception';
import type {
    IPlansDetail,
    IPlansSchedule,
} from '@modules/plans/interfaces/plans.interface';
import { PlansRepository } from '@modules/plans/repositories/plans.repository';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';
import type { IUsersSettings } from '@modules/users/interfaces/users.interface';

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
    ) {}

    /** The start of the week holding the user's today. */
    private currentWeekStart(
        timezone: string,
        { weekStartDow }: Pick<IUsersSettings, 'weekStartDow'>,
    ): string {
        return this.prayerService.weekStartOf(
            localDate(this.clockService.now(), timezone),
            weekStartDow as Weekday,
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
        const plan = await this.plansRepository.findOneByWeek(
            userId,
            this.currentWeekStart(settings.timezone, settings),
        );
        if (!plan) {
            return undefined;
        }
        const points = await this.plansRepository.findPoints(userId, plan.id);

        return new Map(points.map(point => [point.areaId, point.points]));
    }

    /** FR-05, FR-06: tasks and users read plans without importing this module (it depends on them). */
    onApplicationBootstrap(): void {
        this.tasksDomain.useAreaPoints(userId => this.currentPoints(userId));
        this.usersDomain.useOnboardingCheck(async userId => {
            if (!(await this.plansRepository.exists(userId))) {
                throw new PlansNotFoundException();
            }
        });
    }

    /** FR-03: the plan of a week, or `null`; reading never creates data. */
    async getOne(
        userId: string,
        weekStart: string,
    ): Promise<IPlansDetail | null> {
        const plan = await this.plansRepository.findOneByWeek(
            userId,
            weekStart,
        );
        if (!plan) {
            return null;
        }
        const [points, goalTaskIds, rebalances, { settings }] =
            await Promise.all([
                this.plansRepository.findPoints(userId, plan.id),
                this.plansRepository.findGoalTaskIds(userId, plan.id),
                this.plansRepository.findRebalances(userId, plan.id),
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
            weeklyTargetMinutes: settings.weeklyTargetMinutes,
        };
    }

    /**
     * FR-02: one transaction creates the new areas and goal tasks, flags the picked goal tasks and writes the points.
     * New goal tasks go to the area with the most points.
     */
    async create(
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
    ): Promise<IPlansDetail> {
        // Code points, as the database `char_length` check counts them.
        if (Array.from(goalText).length < GOAL_MIN_LENGTH) {
            throw new PlansGoalTooShortException();
        }
        if (this.plansUtil.total([...points, ...newAreas]) !== FOCUS_POINTS) {
            throw new PlansPointsNotNineException();
        }
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);
        const current = this.currentWeekStart(timezone, settings);
        if (weekStart < current) {
            throw new PlansWeekOverException();
        }
        if (
            weekStart !== current &&
            weekStart !== this.plansUtil.addDays(current, 7)
        ) {
            throw new PlansWeekInvalidException();
        }

        await this.databaseService.withTransaction(async tx => {
            const areas = await this.areasDomain.getList(userId, tx);
            if (!points.every(p => areas.some(area => area.id === p.areaId))) {
                throw new PlansNotFoundException();
            }
            const plan = await this.plansRepository.create(
                userId,
                { weekStart, goalText, scheduleMode },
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
            await this.plansRepository.createPoints(
                userId,
                plan.id,
                allPoints,
                tx,
            );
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
        });

        return (await this.getOne(userId, weekStart)) as IPlansDetail;
    }

    /** A2.4 FR-02: the seven days of a week with each focus block's area (arrange) or each area's minutes left (own). */
    async getSchedule(
        userId: string,
        weekStart: string,
    ): Promise<IPlansSchedule> {
        const plan = await this.plansRepository.findOneByWeek(
            userId,
            weekStart,
        );
        if (!plan) {
            throw new PlansNotFoundException();
        }
        const [stored, rebalances, areas, { settings }, days] =
            await Promise.all([
                this.plansRepository.findPoints(userId, plan.id),
                this.plansRepository.findRebalances(userId, plan.id),
                this.areasDomain.getList(userId),
                this.usersDomain.getOneById(userId),
                this.daysDomain.rangeFor(
                    userId,
                    weekStart,
                    this.plansUtil.addDays(weekStart, 6),
                ),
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

        return {
            plan,
            days: days.map(day => ({
                day,
                owners: arrange
                    ? this.plansUtil.allocateBlocks(
                          day.blocks,
                          this.plansUtil.pointsOnDay(
                              points,
                              rebalances,
                              day.date,
                          ),
                      )
                    : new Map(),
            })),
            minutesLeft: arrange
                ? null
                : this.plansUtil.minutesLeft(
                      points,
                      rebalances,
                      days.map(day => day.date),
                      settings.weeklyTargetMinutes,
                  ),
        };
    }
}
