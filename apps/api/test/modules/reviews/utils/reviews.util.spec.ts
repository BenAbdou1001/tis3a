import type { IReviewsComplete } from '@modules/reviews/interfaces/reviews.interface';
import { ReviewsUtil } from '@modules/reviews/utils/reviews.util';
import type { PlansDto } from '@modules/plans/dtos/plans.dto';

describe('ReviewsUtil', () => {
    const util = new ReviewsUtil();

    it.each([
        // verdict, goal tasks, open goal tasks, hint
        ['achieved', 2, 1, true],
        ['achieved', 2, 0, false],
        ['not', 2, 0, true],
        ['not', 2, 1, false],
        ['not', 0, 0, false],
        ['partly', 2, 0, false],
        ['partly', 2, 2, false],
    ] as const)(
        '%s with %i goal tasks, %i open: hint %s',
        (verdict, total, open, expected) => {
            expect(util.mismatchHint(verdict, total, open)).toBe(expected);
        },
    );

    it('maps a completed wrap-up with its next plan', () => {
        const nextPlan = { weekStart: '2026-12-21' } as PlansDto;
        const completed = {
            weekStart: '2026-12-14',
            review: {
                planId: 'p1',
                userId: 'u',
                verdict: 'partly',
                carriedTaskIds: ['t1'],
                droppedTaskIds: ['t2'],
                completedAt: new Date('2026-12-20T18:00:00.000Z'),
            },
            mismatchHint: false,
        } as IReviewsComplete;

        expect(util.mapDto(completed, nextPlan)).toEqual({
            weekStart: '2026-12-14',
            verdict: 'partly',
            carriedTaskIds: ['t1'],
            droppedTaskIds: ['t2'],
            completedAt: '2026-12-20T18:00:00.000Z',
            mismatchHint: false,
            nextPlan,
        });
    });
});
