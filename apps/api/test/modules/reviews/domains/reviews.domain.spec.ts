import type { DatabaseService } from '@common/database/services/database.service';
import type { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansWeekInvalidException } from '@modules/plans/exceptions/plans.week-invalid.exception';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { ReviewsDomain } from '@modules/reviews/domains/reviews.domain';
import type { ReviewsCompleteRequestDto } from '@modules/reviews/dtos/request/reviews.complete.request.dto';
import { ReviewsAlreadyCompletedException } from '@modules/reviews/exceptions/reviews.already-completed.exception';
import { ReviewsCarryInvalidException } from '@modules/reviews/exceptions/reviews.carry-invalid.exception';
import type { ReviewsRepository } from '@modules/reviews/repositories/reviews.repository';
import { ReviewsUtil } from '@modules/reviews/utils/reviews.util';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';

describe('ReviewsDomain.complete', () => {
    const tx = { tx: true };
    const reviewsRepository = { create: vi.fn() };
    const plansDomain = {
        wrap: vi.fn(),
        createWithin: vi.fn(),
        getGoalTaskIds: vi.fn(),
        getOne: vi.fn(),
    };
    const tasksDomain = { getList: vi.fn(), update: vi.fn() };
    const databaseService = {
        withTransaction: vi.fn(async (callback: (t: unknown) => unknown) =>
            callback(tx),
        ),
    };
    const domain = new ReviewsDomain(
        reviewsRepository as unknown as ReviewsRepository,
        new ReviewsUtil(),
        plansDomain as unknown as PlansDomain,
        new PlansUtil(),
        tasksDomain as unknown as TasksDomain,
        databaseService as unknown as DatabaseService,
    );
    const body = (
        overrides: Partial<ReviewsCompleteRequestDto> = {},
    ): ReviewsCompleteRequestDto => ({
        verdict: 'achieved',
        carryTaskIds: ['t1'],
        nextPlan: {
            weekStart: '2026-12-21',
            goalText: 'Ship the second version',
            goalTaskIds: [],
            newGoalTasks: [],
            points: [{ areaId: 'a1', points: 9 }],
            newAreas: [],
            scheduleMode: 'arrange',
        },
        ...overrides,
    });

    beforeEach(() => {
        vi.clearAllMocks();
        plansDomain.wrap.mockResolvedValue({
            plan: { id: 'p1', status: 'active' },
            goalTaskIds: ['g1'],
        });
        // t1, t2 open this week, g1 an open goal task, t3 open outside the week.
        tasksDomain.getList.mockResolvedValue([
            { id: 't1', thisWeek: true },
            { id: 't2', thisWeek: true },
            { id: 'g1', thisWeek: true },
            { id: 't3', thisWeek: false },
        ]);
        reviewsRepository.create.mockImplementation(async (_u, values) => ({
            ...values,
            completedAt: new Date(),
        }));
        plansDomain.getOne.mockResolvedValue({ plan: { id: 'p2' } });
        plansDomain.getGoalTaskIds.mockResolvedValue(null);
    });

    it('wraps, saves, drops the uncarried this-week tasks and creates next week, all in one transaction', async () => {
        const result = await domain.complete('u', '2026-12-14', body());

        expect(databaseService.withTransaction).toHaveBeenCalledOnce();
        expect(plansDomain.wrap).toHaveBeenCalledWith('u', '2026-12-14', tx);
        expect(reviewsRepository.create).toHaveBeenCalledWith(
            'u',
            {
                planId: 'p1',
                verdict: 'achieved',
                carriedTaskIds: ['t1'],
                droppedTaskIds: ['t2', 'g1'],
            },
            tx,
        );
        expect(tasksDomain.update.mock.calls).toEqual([
            ['u', 't2', { thisWeek: false, isGoal: false }, tx],
            ['u', 'g1', { thisWeek: false, isGoal: false }, tx],
        ]);
        expect(plansDomain.createWithin).toHaveBeenCalledWith(
            'u',
            body().nextPlan,
            tx,
        );
        expect(plansDomain.getOne).toHaveBeenCalledWith('u', '2026-12-21');
        // "achieved" with g1 still open.
        expect(result.mismatchHint).toBe(true);
        expect(result.nextPlan).toEqual({ plan: { id: 'p2' } });
    });

    it('does not drop an uncarried task picked as a goal of next week', async () => {
        const next = { ...body().nextPlan, goalTaskIds: ['t2'] };

        await domain.complete('u', '2026-12-14', body({ nextPlan: next }));

        expect(reviewsRepository.create.mock.calls[0]?.[1]).toMatchObject({
            droppedTaskIds: ['g1'],
        });
        expect(tasksDomain.update.mock.calls).toEqual([
            ['u', 'g1', { thisWeek: false, isGoal: false }, tx],
        ]);
    });

    it('clears the goal flag on a carried goal task that is not a goal of next week', async () => {
        await domain.complete(
            'u',
            '2026-12-14',
            body({ carryTaskIds: ['g1'] }),
        );

        expect(tasksDomain.update.mock.calls).toEqual([
            ['u', 't1', { thisWeek: false, isGoal: false }, tx],
            ['u', 't2', { thisWeek: false, isGoal: false }, tx],
            ['u', 'g1', { isGoal: false }, tx],
        ]);
    });

    it("keeps next week's existing plan and its goal tasks in the week", async () => {
        plansDomain.getGoalTaskIds.mockResolvedValue(['t2']);

        await domain.complete('u', '2026-12-14', body());

        expect(plansDomain.getGoalTaskIds).toHaveBeenCalledWith(
            'u',
            '2026-12-21',
            tx,
        );
        expect(plansDomain.createWithin).not.toHaveBeenCalled();
        expect(reviewsRepository.create.mock.calls[0]?.[1]).toMatchObject({
            droppedTaskIds: ['g1'],
        });
        expect(plansDomain.getOne).toHaveBeenCalledWith('u', '2026-12-21');
    });

    it('refuses a next plan for another week with plans.weekInvalid before any write', async () => {
        const next = { ...body().nextPlan, weekStart: '2026-12-28' };

        await expect(
            domain.complete('u', '2026-12-14', body({ nextPlan: next })),
        ).rejects.toThrow(PlansWeekInvalidException);
        expect(databaseService.withTransaction).not.toHaveBeenCalled();
    });

    it('refuses a wrapped week with reviews.alreadyCompleted', async () => {
        plansDomain.wrap.mockResolvedValue({
            plan: { id: 'p1', status: 'wrapped' },
            goalTaskIds: [],
        });

        await expect(
            domain.complete('u', '2026-12-14', body()),
        ).rejects.toThrow(ReviewsAlreadyCompletedException);
        expect(reviewsRepository.create).not.toHaveBeenCalled();
    });

    it('refuses a stored review with reviews.alreadyCompleted', async () => {
        reviewsRepository.create.mockResolvedValue(null);

        await expect(
            domain.complete('u', '2026-12-14', body()),
        ).rejects.toThrow(ReviewsAlreadyCompletedException);
        expect(plansDomain.createWithin).not.toHaveBeenCalled();
    });

    it.each([['t3'], ['unknown']])(
        'refuses to carry %s (not an open this-week task) with reviews.carryInvalid',
        async id => {
            await expect(
                domain.complete(
                    'u',
                    '2026-12-14',
                    body({ carryTaskIds: [id] }),
                ),
            ).rejects.toThrow(ReviewsCarryInvalidException);
            expect(reviewsRepository.create).not.toHaveBeenCalled();
        },
    );
});
