import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import type { PlansCreateRequestDto } from '@modules/plans/dtos/request/plans.create.request.dto';
import { PlansAlreadyExistsException } from '@modules/plans/exceptions/plans.already-exists.exception';
import { PlansGoalTooShortException } from '@modules/plans/exceptions/plans.goal-too-short.exception';
import { PlansNotFoundException } from '@modules/plans/exceptions/plans.not-found.exception';
import { PlansPointsNotNineException } from '@modules/plans/exceptions/plans.points-not-nine.exception';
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
    };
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
            expect(databaseService.withTransaction).not.toHaveBeenCalled();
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
        expect(databaseService.withTransaction).not.toHaveBeenCalled();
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
});
