import type { IDay } from '@modules/days/interfaces/days.interface';
import type { IWeeks } from '@modules/weeks/interfaces/weeks.interface';
import { WeeksUtil } from '@modules/weeks/utils/weeks.util';

describe('WeeksUtil', () => {
    const util = new WeeksUtil();
    const times = (fajr: number) =>
        ({
            times: {
                minutes: {
                    fajr,
                    dhuhr: 750,
                    asr: 900,
                    maghrib: 1040,
                    isha: 1120,
                },
            },
        }) as unknown as Pick<IDay, 'times'>;

    it.each([
        // earliest fajr (minutes), expected grid start
        [[380], 300],
        [[360], 300],
        [[419, 361, 400], 300],
        [[359], 240],
        [[90], 0],
        [[30], 0],
    ])('earliest Fajr %j starts the grid at %i', (fajrs, expected) => {
        expect(util.gridStartMinute(fajrs.map(times))).toBe(expected);
    });

    it('counts elapsed days with a session, never days after today', () => {
        const sessions = [
            { localDate: '2026-12-14' },
            { localDate: '2026-12-14' },
            { localDate: '2026-12-16' },
            { localDate: '2026-12-18' },
        ];

        expect(util.activeDays(sessions, '2026-12-16')).toBe(2);
        expect(util.activeDays([], '2026-12-16')).toBe(0);
    });

    describe('mapDto', () => {
        const a1 = '00000000-0000-4000-8000-0000000000a1';
        const a2 = '00000000-0000-4000-8000-0000000000a2';
        const dates = [14, 15, 16, 17, 18, 19, 20].map(d => `2026-12-${d}`);
        const week = (overrides: Partial<IWeeks>): IWeeks => ({
            weekStart: '2026-12-14',
            today: '2026-12-16',
            isCurrent: true,
            isPast: false,
            weeklyTargetMinutes: 1140,
            plan: null,
            plannedMinutes: [],
            sessions: [],
            days: dates.map((date, i) => ({ date, ...times(380 - i) }) as IDay),
            tasks: [],
            owners: new Map(),
            divisions: [],
            ...overrides,
        });
        const mapped = (overrides: object = {}) => ({
            plan: null,
            days: dates.map(date => ({
                date,
                timezone: 'Africa/Algiers',
                prayers: [],
                blocks: [],
            })),
            sessions: [],
            tasks: [],
            ...overrides,
        });

        it('sums the week, groups sessions per day and counts days up to today', () => {
            const sessions = [
                { areaId: a1, minutes: 60, localDate: '2026-12-14' },
                { areaId: a2, minutes: 30, localDate: '2026-12-16' },
            ];
            const dto = util.mapDto(
                week({ sessions } as Partial<IWeeks>),
                mapped({
                    sessions: [
                        { id: 's1', date: '2026-12-14' },
                        { id: 's2', date: '2026-12-16' },
                    ],
                }) as never,
            );

            expect(dto).toMatchObject({
                plan: null,
                areas: [
                    { areaId: a1, points: 0, loggedMinutes: 60, tasks: [] },
                    { areaId: a2, points: 0, loggedMinutes: 30, tasks: [] },
                ],
                targetMinutes: 1140,
                loggedMinutes: 90,
                sessionsCount: 2,
                activeDays: 2,
                elapsedDays: 3,
                gridRange: { startMinute: 300, endMinute: 1440 },
            });
            expect(dto.days.map(day => day.sessions.map(s => s.id))).toEqual([
                ['s1'],
                [],
                ['s2'],
                [],
                [],
                [],
                [],
            ]);
        });

        it('counts all seven days of a past week and none of next week', () => {
            expect(
                util.mapDto(week({ today: '2026-12-23' }), mapped() as never)
                    .elapsedDays,
            ).toBe(7);
            expect(
                util.mapDto(week({ today: '2026-12-10' }), mapped() as never)
                    .elapsedDays,
            ).toBe(0);
        });

        it('adds areas outside the plan that have work or tasks done this week, with all their tasks', () => {
            const a3 = '00000000-0000-4000-8000-0000000000a3';
            const dto = util.mapDto(
                week({
                    plan: {
                        points: [{ areaId: a1, points: 9 }],
                        goalTasks: [],
                    },
                    plannedMinutes: [{ areaId: a1, minutes: 1140 }],
                    sessions: [
                        { areaId: a3, minutes: 30, localDate: '2026-12-15' },
                    ],
                } as unknown as Partial<IWeeks>),
                mapped({
                    tasks: [
                        { id: 't1', areaId: a1, doneAt: null },
                        {
                            id: 't2',
                            areaId: a3,
                            doneAt: '2026-12-15T10:00:00.000Z',
                        },
                        { id: 't3', areaId: a3, doneAt: null },
                        { id: 't4', areaId: a2, doneAt: null },
                    ],
                }) as never,
            );

            expect(dto.areas.map(area => area.areaId)).toEqual([a1, a3]);
            expect(dto.areas[1]).toEqual({
                areaId: a3,
                points: 0,
                plannedMinutes: 0,
                loggedMinutes: 30,
                expanded: false,
                tasks: [
                    {
                        id: 't2',
                        areaId: a3,
                        doneAt: '2026-12-15T10:00:00.000Z',
                    },
                    { id: 't3', areaId: a3, doneAt: null },
                ],
            });
        });

        it('lists the areas of tasks done this week without a plan', () => {
            const dto = util.mapDto(
                week({}),
                mapped({
                    tasks: [
                        {
                            id: 't1',
                            areaId: a2,
                            doneAt: '2026-12-14T10:00:00.000Z',
                        },
                        {
                            id: 't2',
                            areaId: a1,
                            doneAt: '2026-12-15T10:00:00.000Z',
                        },
                        { id: 't3', areaId: a1, doneAt: null },
                    ],
                }) as never,
            );

            expect(
                dto.areas.map(area => [area.areaId, area.tasks.map(t => t.id)]),
            ).toEqual([
                [a2, ['t1']],
                [a1, ['t2', 't3']],
            ]);
        });

        it('lists the plan areas with planned and logged minutes, their tasks, and expands areas with an open goal task', () => {
            const plan = {
                points: [
                    { areaId: a1, points: 6 },
                    { areaId: a2, points: 3 },
                ],
                goalTasks: [
                    { areaId: a1, doneAt: null },
                    { areaId: a2, doneAt: new Date() },
                ],
            };
            const dto = util.mapDto(
                week({
                    plan,
                    plannedMinutes: [
                        { areaId: a1, minutes: 750 },
                        { areaId: a2, minutes: 390 },
                    ],
                    sessions: [
                        { areaId: a1, minutes: 45, localDate: '2026-12-15' },
                    ],
                } as unknown as Partial<IWeeks>),
                mapped({
                    tasks: [
                        { id: 't1', areaId: a1, doneAt: null },
                        { id: 't2', areaId: a2, doneAt: null },
                        { id: 't3', areaId: 'other', doneAt: null },
                    ],
                }) as never,
            );

            expect(dto.areas).toEqual([
                {
                    areaId: a1,
                    points: 6,
                    plannedMinutes: 750,
                    loggedMinutes: 45,
                    expanded: true,
                    tasks: [{ id: 't1', areaId: a1, doneAt: null }],
                },
                {
                    areaId: a2,
                    points: 3,
                    plannedMinutes: 390,
                    loggedMinutes: 0,
                    expanded: false,
                    tasks: [{ id: 't2', areaId: a2, doneAt: null }],
                },
            ]);
        });
    });

    describe('recapAreas', () => {
        it('rounds planned percentages from the points and sorts by the absolute gap', () => {
            const areas = util.recapAreas(
                [
                    { areaId: 'a1', points: 5 },
                    { areaId: 'a2', points: 3 },
                    { areaId: 'a3', points: 1 },
                ],
                [
                    { areaId: 'a1', minutes: 630 },
                    { areaId: 'a2', minutes: 390 },
                    { areaId: 'a3', minutes: 120 },
                ],
                [
                    { areaId: 'a1', minutes: 60 },
                    { areaId: 'a2', minutes: 120 },
                    { areaId: 'a2', minutes: 60 },
                    { areaId: 'out', minutes: 60 },
                ],
            );

            expect(areas).toEqual(
                expect.arrayContaining([
                    // 3 ÷ 9 = 33 %, 180 ÷ 300 = 60 %.
                    {
                        areaId: 'a2',
                        points: 3,
                        plannedMinutes: 390,
                        loggedMinutes: 180,
                        plannedPct: 33,
                        actualPct: 60,
                        gap: 27,
                    },
                    // 5 ÷ 9 = 56 %, 60 ÷ 300 = 20 %.
                    {
                        areaId: 'a1',
                        points: 5,
                        plannedMinutes: 630,
                        loggedMinutes: 60,
                        plannedPct: 56,
                        actualPct: 20,
                        gap: -36,
                    },
                    {
                        areaId: 'out',
                        points: 0,
                        plannedMinutes: 0,
                        loggedMinutes: 60,
                        plannedPct: 0,
                        actualPct: 20,
                        gap: 20,
                    },
                    // 1 ÷ 9 = 11 %.
                    {
                        areaId: 'a3',
                        points: 1,
                        plannedMinutes: 120,
                        loggedMinutes: 0,
                        plannedPct: 11,
                        actualPct: 0,
                        gap: -11,
                    },
                ]),
            );
            // Largest |gap| first: 36, 27, 20, 11.
            expect(areas.map(area => area.areaId)).toEqual([
                'a1',
                'a2',
                'out',
                'a3',
            ]);
        });

        it('gives every area 0 % actual without logged time; ties keep plan order', () => {
            const areas = util.recapAreas(
                [
                    { areaId: 'a1', points: 6 },
                    { areaId: 'a2', points: 3 },
                    { areaId: 'a3', points: 0 },
                ],
                [],
                [],
            );

            expect(
                areas.map(({ areaId, actualPct, gap }) => [
                    areaId,
                    actualPct,
                    gap,
                ]),
            ).toEqual([
                ['a1', 0, -67],
                ['a2', 0, -33],
                ['a3', 0, 0],
            ]);
        });
    });

    it('maps the recap: goal progress and open this-week tasks grouped by area, plan areas first', () => {
        const task = (id: string, areaId: string, extra: object = {}) =>
            ({ id, areaId, thisWeek: true, doneAt: null, ...extra }) as never;
        const week = {
            weekStart: '2026-12-14',
            plan: {
                plan: { goalText: 'Ship the first version' },
                points: [
                    { areaId: 'a1', points: 6 },
                    { areaId: 'a2', points: 3 },
                ],
                goalTasks: [
                    { doneAt: new Date() },
                    { doneAt: null },
                    { doneAt: new Date() },
                ],
            },
            plannedMinutes: [],
            sessions: [],
        } as unknown as IWeeks;

        const recap = util.mapRecapDto(week, [
            task('t1', 'b'),
            task('t2', 'a2'),
            task('t3', 'a2', { doneAt: '2026-12-15T10:00:00.000Z' }),
            task('t4', 'a1', { thisWeek: false }),
            task('t5', 'a2'),
        ]);

        expect(recap.goal).toEqual({
            goalText: 'Ship the first version',
            doneCount: 2,
            totalCount: 3,
        });
        expect(
            recap.carryOver.map(({ areaId, tasks }) => [
                areaId,
                tasks.map(t => t.id),
            ]),
        ).toEqual([
            ['a2', ['t2', 't5']],
            ['b', ['t1']],
        ]);
    });
});
