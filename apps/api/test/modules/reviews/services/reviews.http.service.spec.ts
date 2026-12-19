import type { ReviewsDomain } from '@modules/reviews/domains/reviews.domain';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { ReviewsHttpService } from '@modules/reviews/services/reviews.http.service';
import { ReviewsUtil } from '@modules/reviews/utils/reviews.util';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

describe('ReviewsHttpService', () => {
    const reviewsDomain = { complete: vi.fn() };
    const service = new ReviewsHttpService(
        reviewsDomain as unknown as ReviewsDomain,
        new ReviewsUtil(),
        new PlansUtil(),
        new TasksUtil(),
    );

    it('maps the review and its next plan to the wire shape', async () => {
        reviewsDomain.complete.mockResolvedValue({
            weekStart: '2026-12-14',
            review: {
                planId: 'p1',
                userId: 'u',
                verdict: 'not',
                carriedTaskIds: [],
                droppedTaskIds: ['t2'],
                completedAt: new Date('2026-12-20T18:00:00.000Z'),
            },
            mismatchHint: true,
            nextPlan: {
                plan: {
                    weekStart: '2026-12-21',
                    goalText: 'Ship the second version',
                    scheduleMode: 'own',
                    status: 'active',
                },
                points: [{ areaId: 'a1', points: 9 }],
                goalTasks: [],
                rebalances: [],
                weeklyTargetMinutes: 1140,
            },
        });

        const { data } = await service.complete('u', '2026-12-14', {
            verdict: 'not',
            carryTaskIds: [],
            nextPlan: {} as never,
        });

        expect(data).toEqual({
            weekStart: '2026-12-14',
            verdict: 'not',
            carriedTaskIds: [],
            droppedTaskIds: ['t2'],
            completedAt: '2026-12-20T18:00:00.000Z',
            mismatchHint: true,
            nextPlan: {
                weekStart: '2026-12-21',
                goalText: 'Ship the second version',
                goalTasks: [],
                points: [{ areaId: 'a1', points: 9, plannedMinutes: 1140 }],
                scheduleMode: 'own',
                status: 'active',
                rebalances: [],
            },
        });
    });
});
