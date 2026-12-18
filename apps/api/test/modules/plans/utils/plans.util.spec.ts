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
// Algiers, ISNA, 2026-06-21 (the A0.4 fixture): Fajr 03:59, Dhuhr 12:50, Asr 16:41, Maghrib 20:10, Isha 21:40.
const ALGIERS_SUMMER = blocksForDay(
    { fajr: 239, dhuhr: 770, asr: 1001, maghrib: 1210, isha: 1300 },
    types,
);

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

    describe('allocateBlocks over the Algiers summer day', () => {
        // Focus blocks, longest first: after_fajr 441, after_dhuhr 141, after_asr 119, before_dhuhr 60 (710),
        // after_maghrib 60 (1240); before_isha is dropped that day. 821 focus minutes in all.
        it('gives 4/3/2 points the hand-computed owners', () => {
            // Remaining minutes (share × 821) before each pick:
            // after_fajr    a 364.9  b 273.7  c 182.4  → a
            // after_dhuhr   a -76.1  b 273.7  c 182.4  → b
            // after_asr     a -76.1  b 132.7  c 182.4  → c
            // before_dhuhr  a -76.1  b 132.7  c  63.4  → b
            // after_maghrib a -76.1  b  72.7  c  63.4  → b
            const owners = util.allocateBlocks(ALGIERS_SUMMER, [
                { areaId: 'a', points: 4 },
                { areaId: 'b', points: 3 },
                { areaId: 'c', points: 2 },
            ]);

            expect(Object.fromEntries(owners)).toEqual({
                after_fajr: 'a',
                after_dhuhr: 'b',
                after_asr: 'c',
                before_dhuhr: 'b',
                after_maghrib: 'b',
            });
        });

        it('gives every focus block to the only area with points', () => {
            const owners = util.allocateBlocks(ALGIERS_SUMMER, [
                { areaId: 'z', points: 0 },
                { areaId: 'a', points: 9 },
                { areaId: 'y', points: 0 },
            ]);

            expect([...owners.values()]).toEqual(Array(5).fill('a'));
        });

        it('gives no area to rest blocks or dropped blocks', () => {
            const owners = util.allocateBlocks(ALGIERS_SUMMER, [
                { areaId: 'a', points: 4 },
                { areaId: 'b', points: 5 },
            ]);

            for (const block of [...REST, 'before_isha' as const]) {
                expect(owners.has(block)).toBe(false);
            }
        });

        it('keeps area order on an exact tie', () => {
            const blocks = blocksForDay(
                { fajr: 239, dhuhr: 770, asr: 1001, maghrib: 1210, isha: 1300 },
                Object.fromEntries(
                    BLOCKS.map(b => [
                        b,
                        b === 'before_dhuhr' || b === 'after_maghrib'
                            ? 'focus'
                            : 'rest',
                    ]),
                ) as Record<Block, BlockType>,
            );

            // Two 60-minute blocks, 3/3/3: first to b (listed first), the earlier start first.
            const owners = util.allocateBlocks(blocks, [
                { areaId: 'b', points: 3 },
                { areaId: 'a', points: 3 },
                { areaId: 'c', points: 3 },
            ]);

            expect(Object.fromEntries(owners)).toEqual({
                before_dhuhr: 'b',
                after_maghrib: 'a',
            });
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
                        owners: new Map([['after_fajr', 'a']]),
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
                        },
                        {
                            name: 'after_isha',
                            start: '22:10',
                            end: '24:00',
                            areaId: null,
                        },
                    ],
                },
            ],
            minutesLeft: null,
        });
    });
});
