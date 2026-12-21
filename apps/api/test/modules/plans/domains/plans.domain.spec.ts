import { CacheService } from '@common/cache/services/cache.service';
import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { BLOCKS } from '@tis3a/contracts';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import type { PlansCreateRequestDto } from '@modules/plans/dtos/request/plans.create.request.dto';
import { PlansAlreadyExistsException } from '@modules/plans/exceptions/plans.already-exists.exception';
import { PlansGoalTooShortException } from '@modules/plans/exceptions/plans.goal-too-short.exception';
import { PlansNotFoundException } from '@modules/plans/exceptions/plans.not-found.exception';
import { PlansPointsNotNineException } from '@modules/plans/exceptions/plans.points-not-nine.exception';
import { PlansRebalanceUnchangedException } from '@modules/plans/exceptions/plans.rebalance-unchanged.exception';
import { PlansWeekInvalidException } from '@modules/plans/exceptions/plans.week-invalid.exception';
import { PlansWeekOverException } from '@modules/plans/exceptions/plans.week-over.exception';
import type { PlansRepository } from '@modules/plans/repositories/plans.repository';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('PlansDomain', () => {
    // Wednesday 16 December 2026 in Algiers: this week starts Monday the 14th, next week the 21st.
    const now = new Date('2026-12-16T10:00:00.000Z');
    const plan = { id: 'p', weekStart: '2026-12-14' };
    const plansRepository = {
        findOneByWeek: vi.fn(),
        exists: vi.fn(),
        findPoints: vi.fn(),
        findGoalTaskIds: vi.fn(),
        findRebalances: vi.fn(),
        create: vi.fn(),
        createPoints: vi.fn(),
        createGoalTasks: vi.fn(),
        deletePoints: vi.fn(),
        createRebalance: vi.fn(),
    };
    const areasDomain = { getList: vi.fn(), create: vi.fn() };
    const tasksDomain = {
        getList: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        useAreaPoints: vi.fn(),
    };
    const settings = {
        timezone: 'Africa/Algiers',
        weekStartDow: 0,
        weeklyTargetMinutes: 1140,
    };
    const usersDomain = {
        getOneById: vi.fn(),
        requireLocation: vi.fn(),
        useOnboardingCheck: vi.fn(),
        useLastPlannedWeek: vi.fn(),
    };
    const daysDomain = { rangeFor: vi.fn() };
    const databaseService = {
        withTransaction: vi.fn(
            async (callback: (tx: unknown) => Promise<unknown>) =>
                callback('tx'),
        ),
    };
    const domain = new PlansDomain(
        plansRepository as unknown as PlansRepository,
        new PlansUtil(),
        areasDomain as unknown as AreasDomain,
        tasksDomain as unknown as TasksDomain,
        usersDomain as unknown as UsersDomain,
        databaseService as unknown as DatabaseService,
        { now: () => now } as unknown as ClockService,
        new PrayerService(),
        daysDomain as unknown as DaysDomain,
        new CacheService({ now: () => now } as unknown as ClockService),
    );
    const body = (
        changes: Partial<PlansCreateRequestDto> = {},
    ): PlansCreateRequestDto => ({
        weekStart: '2026-12-14',
        goalText: 'Finish the draft',
        goalTaskIds: [],
        newGoalTasks: [],
        points: [
            { areaId: 'a', points: 4 },
            { areaId: 'b', points: 5 },
        ],
        newAreas: [],
        scheduleMode: 'arrange',
        ...changes,
    });

    beforeEach(() => {
        vi.clearAllMocks();
        usersDomain.getOneById.mockResolvedValue({ settings });
        usersDomain.requireLocation.mockResolvedValue({
            timezone: 'Africa/Algiers',
        });
        areasDomain.getList.mockResolvedValue([{ id: 'a' }, { id: 'b' }]);
        areasDomain.create.mockImplementation(async (_u, { name }) => ({
            id: `new-${name as string}`,
        }));
        tasksDomain.create.mockImplementation(async (_u, { title }) => ({
            id: `task-${title as string}`,
        }));
        tasksDomain.getList.mockResolvedValue([]);
        plansRepository.create.mockResolvedValue(plan);
        plansRepository.findOneByWeek.mockResolvedValue(plan);
        plansRepository.findPoints.mockResolvedValue([]);
        plansRepository.findGoalTaskIds.mockResolvedValue([]);
        plansRepository.findRebalances.mockResolvedValue([]);
    });

    it.each([8, 10])(
        'refuses %i points with pointsNotNine and writes nothing',
        async total => {
            await expect(
                domain.create(
                    'u',
                    body({
                        points: [{ areaId: 'a', points: total - 3 }],
                        newAreas: [{ name: 'Home', points: 3 }],
                    }),
                ),
            ).rejects.toThrow(PlansPointsNotNineException);
            expect(plansRepository.create).not.toHaveBeenCalled();
        },
    );

    it('refuses a goal under 10 characters (code points, as the database counts) with goalTooShort', async () => {
        for (const goalText of ['Too short', '🎯🎯🎯🎯🎯']) {
            await expect(
                domain.create('u', body({ goalText })),
            ).rejects.toThrow(PlansGoalTooShortException);
        }
    });

    it('refuses a past week with weekOver, a misaligned or far week with weekInvalid', async () => {
        await expect(
            domain.create('u', body({ weekStart: '2026-12-07' })),
        ).rejects.toThrow(PlansWeekOverException);
        for (const weekStart of ['2026-12-15', '2026-12-28']) {
            await expect(
                domain.create('u', body({ weekStart })),
            ).rejects.toThrow(PlansWeekInvalidException);
        }
        expect(plansRepository.create).not.toHaveBeenCalled();
    });

    it('follows the user week-start day', async () => {
        usersDomain.getOneById.mockResolvedValue({
            settings: { ...settings, weekStartDow: 5 },
        });

        await domain.create('u', body({ weekStart: '2026-12-12' }));

        expect(plansRepository.create).toHaveBeenCalledWith(
            'u',
            {
                weekStart: '2026-12-12',
                goalText: 'Finish the draft',
                scheduleMode: 'arrange',
            },
            'tx',
        );
    });

    it('skips the short week before a week-start change: never planned, the week after it is next (A1.8 FR-04)', async () => {
        usersDomain.getOneById.mockResolvedValue({
            settings: {
                ...settings,
                weekStartDowNext: 5,
                weekStartNextFrom: '2026-12-26',
            },
        });

        await expect(
            domain.create('u', body({ weekStart: '2026-12-21' })),
        ).rejects.toThrow(PlansWeekInvalidException);
        await domain.create('u', body({ weekStart: '2026-12-26' }));

        expect(plansRepository.create).toHaveBeenCalledWith(
            'u',
            expect.objectContaining({ weekStart: '2026-12-26' }),
            'tx',
        );
    });

    it('refuses an area that is not an active one of the user', async () => {
        await expect(
            domain.create(
                'u',
                body({
                    points: [
                        { areaId: 'a', points: 4 },
                        { areaId: 'x', points: 5 },
                    ],
                }),
            ),
        ).rejects.toThrow(PlansNotFoundException);
        expect(plansRepository.create).not.toHaveBeenCalled();
    });

    it('refuses a second plan for the week with alreadyExists', async () => {
        plansRepository.create.mockResolvedValue(null);

        await expect(domain.create('u', body())).rejects.toThrow(
            PlansAlreadyExistsException,
        );
        expect(plansRepository.createPoints).not.toHaveBeenCalled();
    });

    it('creates areas and goal tasks in one transaction, new goal tasks in the area with the most points', async () => {
        await domain.create(
            'u',
            body({
                weekStart: '2026-12-21',
                goalTaskIds: ['t1'],
                newGoalTasks: ['Outline'],
                points: [{ areaId: 'a', points: 3 }],
                newAreas: [{ name: 'Home', points: 6 }],
            }),
        );

        expect(areasDomain.create).toHaveBeenCalledWith(
            'u',
            { name: 'Home' },
            'tx',
        );
        expect(tasksDomain.update).toHaveBeenCalledWith(
            'u',
            't1',
            { isGoal: true, thisWeek: true },
            'tx',
        );
        expect(tasksDomain.create).toHaveBeenCalledWith(
            'u',
            {
                title: 'Outline',
                areaId: 'new-Home',
                isGoal: true,
                thisWeek: true,
            },
            'tx',
        );
        expect(plansRepository.createPoints).toHaveBeenCalledWith(
            'u',
            'p',
            [
                { areaId: 'a', points: 3 },
                { areaId: 'new-Home', points: 6 },
            ],
            'tx',
        );
        expect(plansRepository.createGoalTasks).toHaveBeenCalledWith(
            'u',
            'p',
            ['t1', 'task-Outline'],
            'tx',
        );
        expect(databaseService.withTransaction).toHaveBeenCalledOnce();
    });

    it('reads null for a week without a plan', async () => {
        plansRepository.findOneByWeek.mockResolvedValue(null);

        expect(await domain.getOne('u', '2026-12-14')).toBeNull();
        expect(plansRepository.findPoints).not.toHaveBeenCalled();
    });

    it('reads the goal tasks in position order with the weekly target', async () => {
        plansRepository.findGoalTaskIds.mockResolvedValue(['t2', 't1']);
        tasksDomain.getList.mockResolvedValue([{ id: 't1' }, { id: 't2' }]);

        const detail = await domain.getOne('u', '2026-12-14');

        expect(tasksDomain.getList).toHaveBeenCalledWith('u', {
            ids: ['t2', 't1'],
        });
        expect(detail?.goalTasks).toEqual([{ id: 't2' }, { id: 't1' }]);
        expect(detail?.weeklyTargetMinutes).toBe(1140);
    });

    describe('lookups registered at bootstrap', () => {
        const registered = () => {
            domain.onApplicationBootstrap();

            return {
                areaPoints: tasksDomain.useAreaPoints.mock.calls[0]?.[0] as (
                    userId: string,
                ) => Promise<ReadonlyMap<string, number> | undefined>,
                onboardingCheck: usersDomain.useOnboardingCheck.mock
                    .calls[0]?.[0] as (userId: string) => Promise<void>,
            };
        };

        it("gives tasks the points of the current week's plan", async () => {
            plansRepository.findPoints.mockResolvedValue([
                { areaId: 'a', points: 0 },
            ]);

            const points = await registered().areaPoints('u');

            expect(plansRepository.findOneByWeek).toHaveBeenCalledWith(
                'u',
                '2026-12-14',
            );
            expect(points?.get('a')).toBe(0);
        });

        it('gives tasks nothing without a location or a plan', async () => {
            const { areaPoints } = registered();
            plansRepository.findOneByWeek.mockResolvedValue(null);
            expect(await areaPoints('u')).toBeUndefined();

            usersDomain.getOneById.mockResolvedValue({
                settings: { ...settings, timezone: null },
            });
            expect(await areaPoints('u')).toBeUndefined();
        });

        it('refuses onboarding without any plan', async () => {
            const { onboardingCheck } = registered();
            plansRepository.exists.mockResolvedValue(false);
            await expect(onboardingCheck('u')).rejects.toThrow(
                PlansNotFoundException,
            );

            plansRepository.exists.mockResolvedValue(true);
            await expect(onboardingCheck('u')).resolves.toBeUndefined();
        });
    });

    describe('getSchedule', () => {
        // Every block focus: a day of ten blocks, after_fajr (441 minutes) the longest.
        const blocks = blocksForDay(
            { fajr: 239, dhuhr: 770, asr: 1001, maghrib: 1210, isha: 1300 },
            Object.fromEntries(BLOCKS.map(b => [b, 'focus'])) as never,
        );
        const week = Array.from({ length: 7 }, (_, i) => ({
            date: new PlansUtil().addDays('2026-12-14', i),
            blocks,
        }));

        beforeEach(() => {
            daysDomain.rangeFor.mockResolvedValue(week);
            // Stored in another order than the areas: ties must follow the areas.
            plansRepository.findPoints.mockResolvedValue([
                { areaId: 'b', points: 0 },
                { areaId: 'a', points: 9 },
            ]);
        });

        it('refuses a week without a plan with notFound', async () => {
            plansRepository.findOneByWeek.mockResolvedValue(null);

            await expect(
                domain.getSchedule('u', '2026-12-21'),
            ).rejects.toBeInstanceOf(PlansNotFoundException);
        });

        it('reads the seven days of the week and allocates each day from its points', async () => {
            plansRepository.findOneByWeek.mockResolvedValue({
                ...plan,
                scheduleMode: 'arrange',
            });
            // Stored points are the rebalanced ones; the days before keep `before`.
            plansRepository.findPoints.mockResolvedValue([
                { areaId: 'b', points: 9 },
                { areaId: 'a', points: 0 },
            ]);
            plansRepository.findRebalances.mockResolvedValue([
                {
                    effectiveDate: '2026-12-17',
                    before: { a: 9, b: 0 },
                    after: { a: 0, b: 9 },
                },
            ]);

            const schedule = await domain.getSchedule('u', '2026-12-14');

            expect(daysDomain.rangeFor).toHaveBeenCalledWith(
                'u',
                '2026-12-14',
                '2026-12-20',
            );
            expect(schedule.minutesLeft).toBeNull();
            expect(
                schedule.days.map(({ owners }) => owners.get('after_fajr')),
            ).toEqual(['a', 'a', 'a', 'b', 'b', 'b', 'b']);
        });

        it('leaves every block unassigned in own mode and lists minutes left in area order', async () => {
            plansRepository.findOneByWeek.mockResolvedValue({
                ...plan,
                scheduleMode: 'own',
            });

            const schedule = await domain.getSchedule('u', '2026-12-14');

            expect(schedule.days.every(({ owners }) => owners.size === 0)).toBe(
                true,
            );
            expect(schedule.minutesLeft).toEqual([
                { areaId: 'a', minutes: 1140 },
                { areaId: 'b', minutes: 0 },
            ]);
        });
    });

    describe('rebalance', () => {
        const rebalance = (points: { areaId: string; points: number }[]) =>
            domain.rebalance('u', '2026-12-14', { points });

        beforeEach(() => {
            plansRepository.findPoints.mockResolvedValue([
                { areaId: 'a', points: 4 },
                { areaId: 'b', points: 5 },
            ]);
        });

        it('stores the history from today (Wednesday) and replaces the points in one transaction', async () => {
            await rebalance([
                { areaId: 'a', points: 6 },
                { areaId: 'b', points: 3 },
            ]);

            expect(databaseService.withTransaction).toHaveBeenCalledOnce();
            expect(plansRepository.createRebalance).toHaveBeenCalledWith(
                'u',
                {
                    planId: 'p',
                    effectiveDate: '2026-12-16',
                    appliedAt: now,
                    before: { a: 4, b: 5 },
                    after: { a: 6, b: 3 },
                },
                'tx',
            );
            expect(plansRepository.deletePoints).toHaveBeenCalledWith(
                'u',
                'p',
                'tx',
            );
            expect(plansRepository.createPoints).toHaveBeenCalledWith(
                'u',
                'p',
                [
                    { areaId: 'a', points: 6 },
                    { areaId: 'b', points: 3 },
                ],
                'tx',
            );
        });

        it('keeps a plan area left out at 0, so earlier days keep its points', async () => {
            await rebalance([{ areaId: 'a', points: 9 }]);

            expect(
                plansRepository.createRebalance.mock.calls[0]?.[1],
            ).toMatchObject({ after: { a: 9, b: 0 } });
        });

        it('refuses the current points with rebalanceUnchanged and writes nothing', async () => {
            for (const points of [
                [
                    { areaId: 'b', points: 5 },
                    { areaId: 'a', points: 4 },
                ],
                // A new area at 0 changes nothing either.
                [
                    { areaId: 'a', points: 4 },
                    { areaId: 'b', points: 5 },
                    { areaId: 'c', points: 0 },
                ],
            ]) {
                areasDomain.getList.mockResolvedValue([
                    { id: 'a' },
                    { id: 'b' },
                    { id: 'c' },
                ]);
                await expect(rebalance(points)).rejects.toThrow(
                    PlansRebalanceUnchangedException,
                );
            }
            expect(plansRepository.createRebalance).not.toHaveBeenCalled();
            expect(plansRepository.deletePoints).not.toHaveBeenCalled();
        });

        it.each([8, 10])(
            'refuses %i points with pointsNotNine',
            async total => {
                await expect(
                    rebalance([{ areaId: 'a', points: total }]),
                ).rejects.toThrow(PlansPointsNotNineException);
                expect(databaseService.withTransaction).not.toHaveBeenCalled();
            },
        );

        it('refuses a past week with weekOver, any other week with weekInvalid', async () => {
            const points = [{ areaId: 'a', points: 9 }];
            await expect(
                domain.rebalance('u', '2026-12-07', { points }),
            ).rejects.toThrow(PlansWeekOverException);
            for (const weekStart of ['2026-12-21', '2026-12-15']) {
                await expect(
                    domain.rebalance('u', weekStart, { points }),
                ).rejects.toThrow(PlansWeekInvalidException);
            }
            expect(plansRepository.createRebalance).not.toHaveBeenCalled();
        });

        it('refuses a week without a plan or an unknown area with notFound', async () => {
            await expect(
                rebalance([{ areaId: 'z', points: 9 }]),
            ).rejects.toThrow(PlansNotFoundException);
            plansRepository.findOneByWeek.mockResolvedValue(null);
            await expect(
                rebalance([{ areaId: 'a', points: 9 }]),
            ).rejects.toThrow(PlansNotFoundException);
            expect(plansRepository.createRebalance).not.toHaveBeenCalled();
        });
    });
});
