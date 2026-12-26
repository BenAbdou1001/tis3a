import type { HabitWeekState } from '@tis3a/contracts';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type {
    IWeeks,
    IWeeksRecap,
} from '@modules/weeks/interfaces/weeks.interface';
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
                activeDays: 2,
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

    it('recaps the plan areas in plan order, then the areas outside the plan', () => {
        expect(
            util.recapAreas(
                [
                    { areaId: 'a1', points: 5 },
                    { areaId: 'a2', points: 4 },
                ],
                [
                    { areaId: 'a1', minutes: 630 },
                    { areaId: 'a2', minutes: 510 },
                ],
                [
                    { areaId: 'out', minutes: 60 },
                    { areaId: 'a2', minutes: 120 },
                    { areaId: 'a2', minutes: 60 },
                ],
            ),
        ).toEqual([
            { areaId: 'a1', points: 5, plannedMinutes: 630, loggedMinutes: 0 },
            {
                areaId: 'a2',
                points: 4,
                plannedMinutes: 510,
                loggedMinutes: 180,
            },
            { areaId: 'out', points: 0, plannedMinutes: 0, loggedMinutes: 60 },
        ]);
    });

    describe('keptHabit', () => {
        const habit = (name: string, ...states: HabitWeekState[]) => ({
            name,
            week: states.map(state => ({ date: '', state })),
        });

        it('names the habit done on the largest part of its days, then on the most days', () => {
            expect(
                util.keptHabit([
                    habit('read', 'done', 'rest', 'done', 'done'),
                    habit('walk', 'none', 'none', 'done', 'late'),
                    habit('quran', 'none', 'done', 'late', 'done'),
                ]),
            ).toEqual({ name: 'quran', done: 3, total: 3 });
        });

        it('leaves out the days before it, after today, and today while it is open', () => {
            expect(
                util.keptHabit([
                    habit('read', 'none', 'missed', 'done', 'today', 'ahead'),
                ]),
            ).toEqual({ name: 'read', done: 1, total: 2 });
        });

        it('is null while none was kept', () => {
            expect(util.keptHabit([habit('read', 'missed')])).toBeNull();
            expect(util.keptHabit([])).toBeNull();
        });
    });

    it('maps the recap: goal progress, the days with their line, and open this-week tasks grouped by area, plan areas first', () => {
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
            days: [{ date: '2026-12-14' }, { date: '2026-12-15' }],
            sessions: [
                { areaId: 'a2', localDate: '2026-12-15', minutes: 30 },
                { areaId: 'a1', localDate: '2026-12-15', minutes: 60 },
                { areaId: 'a2', localDate: '2026-12-15', minutes: 15 },
            ],
            notes: new Map([['2026-12-15', 'A calm day']]),
            best: { prayer: 'fajr', minutes: 60 },
            habit: null,
        } as unknown as IWeeksRecap;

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
        expect(recap.days).toEqual([
            { date: '2026-12-14', note: null, areas: [] },
            {
                date: '2026-12-15',
                note: 'A calm day',
                areas: [
                    { areaId: 'a2', minutes: 45 },
                    { areaId: 'a1', minutes: 60 },
                ],
            },
        ]);
        expect(recap).toMatchObject({
            best: { prayer: 'fajr', minutes: 60 },
            habit: null,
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
