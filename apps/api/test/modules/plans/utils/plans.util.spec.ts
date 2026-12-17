import { PlansUtil } from '@modules/plans/utils/plans.util';

describe('PlansUtil', () => {
    const util = new PlansUtil();

    it('plans 8.5 h for 4 points of a 19 h target, rounded to 30 minutes', () => {
        expect(util.plannedMinutes(4, 1140)).toBe(510);
        expect(util.plannedMinutes(9, 1140)).toBe(1140);
        expect(util.plannedMinutes(0, 1140)).toBe(0);
        expect(util.plannedMinutes(1, 1140)).toBe(120);
        expect(util.plannedMinutes(1, 600)).toBe(60);
    });

    it('moves a date by whole days across months and years', () => {
        expect(util.addDays('2026-12-28', 7)).toBe('2027-01-04');
        expect(util.addDays('2026-03-30', -1)).toBe('2026-03-29');
    });

    it('totals points and picks the area with the most, the first listed on a tie', () => {
        const points = [
            { areaId: 'a', points: 2 },
            { areaId: 'b', points: 4 },
            { areaId: 'c', points: 4 },
        ];

        expect(util.total(points)).toBe(10);
        expect(util.goalAreaId(points)).toBe('b');
        expect(util.goalAreaId([])).toBeUndefined();
    });

    it('maps a plan with planned minutes and its rebalances', () => {
        const dto = util.mapDto(
            {
                plan: {
                    id: 'p',
                    userId: 'u',
                    weekStart: '2026-12-14',
                    goalText: 'Finish the draft',
                    scheduleMode: 'arrange',
                    status: 'active',
                    createdAt: new Date(),
                    updatedAt: new Date(),
                },
                points: [{ areaId: 'a', points: 4 }],
                goalTasks: [],
                rebalances: [
                    {
                        id: 'r',
                        planId: 'p',
                        userId: 'u',
                        effectiveDate: '2026-12-16',
                        appliedAt: new Date('2026-12-16T10:00:00.000Z'),
                        before: { a: 4 },
                        after: { a: 5 },
                    },
                ],
                weeklyTargetMinutes: 1140,
            },
            [],
        );

        expect(dto).toEqual({
            weekStart: '2026-12-14',
            goalText: 'Finish the draft',
            goalTasks: [],
            points: [{ areaId: 'a', points: 4, plannedMinutes: 510 }],
            scheduleMode: 'arrange',
            status: 'active',
            rebalances: [
                {
                    effectiveDate: '2026-12-16',
                    appliedAt: '2026-12-16T10:00:00.000Z',
                    before: { a: 4 },
                    after: { a: 5 },
                },
            ],
        });
    });
});
