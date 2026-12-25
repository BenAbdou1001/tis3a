import { BLOCKS } from '@tis3a/contracts';
import type { Block, BlockType } from '@tis3a/contracts';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import { PlansUtil } from '@modules/plans/utils/plans.util';

const REST: Block[] = [
    'before_fajr',
    'before_asr',
    'before_maghrib',
    'after_isha',
];
const types = Object.fromEntries(
    BLOCKS.map(b => [b, REST.includes(b) ? 'rest' : 'focus']),
) as Record<Block, BlockType>;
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

    describe('arrangeWeek', () => {
        // Algiers in winter, default focus blocks: 293, 60, 73, 64 and 58 minutes. The web's test checks the same week.
        const blocks = blocksForDay(
            { fajr: 385, dhuhr: 768, asr: 920, maghrib: 1057, isha: 1145 },
            types,
        );
        const days = Array.from({ length: 7 }, (_, i) => ({
            date: util.addDays('2026-12-26', i),
            blocks,
        }));
        const before = { date: '2026-12-25', minute: 1260 };
        const points = [
            { areaId: 'a', points: 4 },
            { areaId: 'b', points: 3 },
            { areaId: 'c', points: 2 },
        ];
        const slots = (week: ReturnType<typeof util.arrangeWeek>) =>
            week.flatMap(day => [...day.values()]);
        const minutesOf = (
            week: ReturnType<typeof util.arrangeWeek>,
        ): number[] =>
            points.map(({ areaId }) =>
                slots(week)
                    .filter(slot => slot.areaId === areaId)
                    .reduce((sum, { minutes }) => sum + minutes, 0),
            );

        it('adds up to the planned hours in sessions of 90 minutes at most', () => {
            const week = util.arrangeWeek(days, points, [], before, 1140);

            expect(minutesOf(week)).toEqual([510, 390, 240]);
            expect(slots(week).every(({ minutes }) => minutes <= 90)).toBe(
                true,
            );
            expect(week.map(day => day.get('after_fajr')?.areaId)).toEqual([
                'a',
                'a',
                'b',
                'a',
                'b',
                'a',
                'c',
            ]);
            for (const block of REST) {
                expect(week.some(day => day.has(block))).toBe(false);
            }
        });

        it('places a plan made in the middle of the week in the time left', () => {
            // Tuesday 13:00: that morning is over.
            const week = util.arrangeWeek(
                days,
                points,
                [],
                { date: '2026-12-29', minute: 780 },
                1140,
            );

            expect(week.slice(0, 3).every(day => day.size === 0)).toBe(true);
            expect(week[3].has('after_fajr')).toBe(false);
            expect(minutesOf(week)).toEqual([510, 390, 240]);
        });

        it('moves only what is ahead of a rebalance, to the hours it leaves', () => {
            const made = util.arrangeWeek(days, points, [], before, 1140);
            // From Wednesday 13:00: a 4 → 0, b 3 → 7.
            const week = util.arrangeWeek(
                days,
                [
                    { areaId: 'a', points: 0 },
                    { areaId: 'b', points: 7 },
                    { areaId: 'c', points: 2 },
                ],
                [
                    {
                        date: '2026-12-30',
                        minute: 780,
                        before: { a: 4, b: 3, c: 2 },
                        after: { a: 0, b: 7, c: 2 },
                    },
                ],
                before,
                1140,
            );

            expect(week.slice(0, 4)).toEqual(made.slice(0, 4));
            // Both blocks before Dhuhr are over.
            const over = ['after_fajr', 'before_dhuhr'] as const;
            for (const block of over) {
                expect(week[4].get(block)).toEqual(made[4].get(block));
            }
            const ahead = [
                ...[...week[4]].filter(([name]) => !over.some(b => b === name)),
                ...week.slice(5).flatMap(day => [...day]),
            ];
            expect(ahead.some(([, slot]) => slot.areaId === 'a')).toBe(false);
            // Four days of 3 points and three of 7: 390 and 900 a week.
            expect(minutesOf(week)[1]).toBe(600);
            expect(minutesOf(week)[2]).toBe(240);
        });

        it('fills whole blocks when the hours need them, and no more', () => {
            const week = util.arrangeWeek(
                days,
                [{ areaId: 'a', points: 9 }],
                [],
                before,
                4200,
            );

            // 270 + 60 + 60 + 60 + 30 a day.
            expect(slots(week).reduce((sum, s) => sum + s.minutes, 0)).toBe(
                480 * 7,
            );
        });
    });

    describe('pointsOnDay with several rebalances', () => {
        // Stored points hold the latest rebalance (A3.2 replaces them); the first `before` holds the planned ones.
        const points = [
            { areaId: 'a', points: 0 },
            { areaId: 'b', points: 9 },
        ];
        const rebalances: {
            effectiveDate: string;
            before: Record<string, number>;
            after: Record<string, number>;
        }[] = [
            {
                effectiveDate: '2026-12-16',
                before: { a: 4, b: 5 },
                after: { a: 6, b: 3 },
            },
            {
                effectiveDate: '2026-12-18',
                before: { a: 6, b: 3 },
                after: { a: 1, b: 8 },
            },
            {
                effectiveDate: '2026-12-18',
                before: { a: 1, b: 8 },
                after: { b: 9 },
            },
        ];

        it('gives the stored points when the week was never rebalanced', () => {
            expect(util.pointsOnDay(points, [], '2026-12-14')).toBe(points);
        });

        it.each([
            ['2026-12-14', [4, 5]],
            ['2026-12-15', [4, 5]],
            ['2026-12-16', [6, 3]],
            ['2026-12-17', [6, 3]],
            // The later of two rebalances on one day wins; an area it leaves out has 0.
            ['2026-12-18', [0, 9]],
            ['2026-12-20', [0, 9]],
        ])('on %s gives %j', (date, want) => {
            expect(
                util
                    .pointsOnDay(points, rebalances, date)
                    .map(point => point.points),
            ).toEqual(want);
        });
    });

    it('gives the planned minutes left per area, a seventh per day under the points of that day', () => {
        const points = [
            { areaId: 'a', points: 4 },
            { areaId: 'b', points: 5 },
        ];
        const dates = Array.from({ length: 7 }, (_, i) =>
            util.addDays('2026-12-14', i),
        );

        expect(util.minutesLeft(points, [], dates, 1140)).toEqual([
            { areaId: 'a', minutes: 510 },
            { areaId: 'b', minutes: 630 },
        ]);
        // Rebalanced to 9/0 from the 5th day (stored): (4 × 510 + 3 × 1140) ÷ 7 = 780.
        expect(
            util.minutesLeft(
                [
                    { areaId: 'a', points: 9 },
                    { areaId: 'b', points: 0 },
                ],
                [
                    {
                        effectiveDate: '2026-12-18',
                        before: { a: 4, b: 5 },
                        after: { a: 9, b: 0 },
                    },
                ],
                dates,
                1140,
            ),
        ).toEqual([
            { areaId: 'a', minutes: 780 },
            { areaId: 'b', minutes: 360 },
        ]);
    });

    it('maps a schedule with only existing blocks and their owners', () => {
        const dto = util.mapScheduleDto(
            {
                plan: { weekStart: '2026-12-14', scheduleMode: 'arrange' },
                days: [
                    {
                        day: { date: '2026-12-14' },
                        owners: new Map([
                            ['after_fajr', { areaId: 'a', minutes: 90 }],
                        ]),
                    },
                ],
                minutesLeft: null,
            } as never,
            [
                [
                    {
                        name: 'after_fajr',
                        start: '04:29',
                        end: '11:50',
                        durationMinutes: 441,
                        type: 'focus',
                        exists: true,
                    },
                    {
                        name: 'before_isha',
                        start: '21:40',
                        end: '21:40',
                        durationMinutes: 0,
                        type: 'focus',
                        exists: false,
                    },
                    {
                        name: 'after_isha',
                        start: '22:10',
                        end: '24:00',
                        durationMinutes: 110,
                        type: 'rest',
                        exists: true,
                    },
                ],
            ],
        );

        expect(dto).toEqual({
            weekStart: '2026-12-14',
            scheduleMode: 'arrange',
            days: [
                {
                    date: '2026-12-14',
                    blocks: [
                        {
                            name: 'after_fajr',
                            start: '04:29',
                            end: '11:50',
                            areaId: 'a',
                            plannedMinutes: 90,
                        },
                        {
                            name: 'after_isha',
                            start: '22:10',
                            end: '24:00',
                            areaId: null,
                            plannedMinutes: null,
                        },
                    ],
                },
            ],
            minutesLeft: null,
        });
    });
});
