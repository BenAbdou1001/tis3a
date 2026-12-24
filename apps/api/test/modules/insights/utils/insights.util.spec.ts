import type {
    InsightsFocusDto,
    InsightsHabitDto,
    InsightsPeriodDto,
} from '@tis3a/contracts';
import { PRAYER_PERIODS } from '@tis3a/contracts';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { IHabitsRecords } from '@modules/habits/interfaces/habits.interface';
import type {
    IInsightsAreaFigures,
    IInsightsSession,
} from '@modules/insights/interfaces/insights.interface';
import { InsightsUtil } from '@modules/insights/utils/insights.util';

const util = new InsightsUtil();
// Fajr 06:00, Dhuhr 12:30, Asr 15:30, Maghrib 18:00, Isha 19:30.
const day = (date: string): IDay =>
    ({
        date,
        times: {
            minutes: {
                fajr: 360,
                dhuhr: 750,
                asr: 930,
                maghrib: 1080,
                isha: 1170,
            },
        },
    }) as unknown as IDay;
const session = (
    localDate: string,
    startMinute: number,
    minutes: number,
    areaId = 'a1',
    taskId: string | null = null,
): IInsightsSession => ({ areaId, taskId, localDate, startMinute, minutes });
const focus = (minutes: number, sessions: number): InsightsFocusDto => ({
    minutes,
    sessions,
    activeDays: 1,
    averageMinutes: sessions ? Math.round(minutes / sessions) : 0,
    longestMinutes: 0,
});
/** `top` minutes in `fajrDhuhr`, the rest spread over the five other periods (each below `top`). */
const periods = (top: number, total: number): InsightsPeriodDto[] =>
    PRAYER_PERIODS.map((period, i) => ({
        period,
        minutes:
            period === 'fajrDhuhr'
                ? top
                : Math.floor((total - top) / 5) +
                  (i === 0 ? (total - top) % 5 : 0),
        sessions: 0,
        averageMinutes: 0,
        topAreaId: null,
        topWeekday: null,
    }));
const habit = (
    habitId: string,
    done: number,
    daysOnRecord: number,
    late = 0,
): InsightsHabitDto => ({
    habitId,
    done,
    daysOnRecord,
    late,
    ratePct: null,
});
const area = (
    areaId: string,
    plannedMinutes: number,
    loggedMinutes: number,
): IInsightsAreaFigures => ({ areaId, plannedMinutes, loggedMinutes });
/** Observation keys for inputs that fire nothing but what is given. */
const keys = (
    input: Partial<Parameters<InsightsUtil['observations']>[0]>,
): string[] =>
    util
        .observations({
            focus: focus(100, 3),
            previous: null,
            periods: periods(0, 100).map(p => ({ ...p, minutes: 0 })),
            areas: [],
            planned: [],
            habits: [],
            ...input,
        })
        .map(observation => observation.key);

describe('InsightsUtil.periods', () => {
    it('splits a session crossing Dhuhr and counts it once, in the period it started', () => {
        const rows = util.periods(
            [session('2026-12-14', 720, 60)],
            [day('2026-12-14')],
        );

        expect(rows.find(r => r.period === 'fajrDhuhr')).toEqual({
            period: 'fajrDhuhr',
            minutes: 30,
            sessions: 1,
            averageMinutes: 60,
            topAreaId: 'a1',
            topWeekday: 0,
        });
        expect(rows.find(r => r.period === 'dhuhrAsr')).toEqual({
            period: 'dhuhrAsr',
            minutes: 30,
            sessions: 0,
            averageMinutes: 0,
            topAreaId: 'a1',
            topWeekday: 0,
        });
    });

    it.each([
        // start, minutes, the period it starts in
        [0, 30, 'beforeFajr'],
        [360, 30, 'fajrDhuhr'],
        [1169, 1, 'maghribIsha'],
        [1170, 30, 'afterIsha'],
    ])(
        'a session at minute %i (%i min) starts in %s',
        (start, minutes, period) => {
            const rows = util.periods(
                [session('2026-12-14', start, minutes)],
                [day('2026-12-14')],
            );

            expect(rows.find(r => r.sessions === 1)?.period).toBe(period);
        },
    );

    it('keeps minutes past midnight in afterIsha', () => {
        const rows = util.periods(
            [session('2026-12-14', 1400, 80)],
            [day('2026-12-14')],
        );

        expect(rows.find(r => r.period === 'afterIsha')?.minutes).toBe(80);
        expect(rows.find(r => r.period === 'beforeFajr')?.minutes).toBe(0);
    });

    it('returns all six periods in day order', () => {
        expect(util.periods([], []).map(r => r.period)).toEqual([
            ...PRAYER_PERIODS,
        ]);
    });
});

describe('InsightsUtil.focus', () => {
    it('sums minutes, counts sessions and active days, rounds the average', () => {
        expect(
            util.focus([
                session('2026-12-14', 480, 50),
                session('2026-12-14', 600, 25),
                session('2026-12-15', 480, 25),
            ]),
        ).toEqual({
            minutes: 100,
            sessions: 3,
            activeDays: 2,
            averageMinutes: 33,
            longestMinutes: 50,
        });
        expect(util.focus([])).toEqual({
            minutes: 0,
            sessions: 0,
            activeDays: 0,
            averageMinutes: 0,
            longestMinutes: 0,
        });
    });
});

describe('InsightsUtil ranges', () => {
    it.each([
        ['2026-01-01', '2027-01-01', false],
        ['2026-01-01', '2027-01-02', true],
    ])('%s to %s too long: %s', (from, to, tooLong) => {
        expect(util.rangeTooLong(from, to)).toBe(tooLong);
    });

    it('cuts the previous period at the same distance as today cuts this one', () => {
        expect(
            util.previousRange('2026-12-14', '2026-12-20', '2026-12-16'),
        ).toEqual({ from: '2026-12-07', to: '2026-12-09' });
        expect(
            util.previousRange('2026-11-01', '2026-11-30', '2026-12-16'),
        ).toEqual({ from: '2026-10-02', to: '2026-10-31' });
    });

    it('has no previous period when no day has elapsed', () => {
        expect(
            util.previousRange('2026-12-21', '2026-12-27', '2026-12-16'),
        ).toBeNull();
    });
});

describe('InsightsUtil.areas', () => {
    it('counts logged time only on plan days; plan areas first, then every other area with a session', () => {
        expect(
            util.areas(
                [{ areaId: 'a1', minutes: 300 }],
                ['2026-12-14'],
                [
                    session('2026-12-14', 480, 60, 'a1'),
                    session('2026-12-14', 600, 30, 'a2'),
                    session('2026-12-13', 480, 90, 'a1'),
                    session('2026-12-13', 600, 45, 'a3'),
                ],
            ),
        ).toEqual([area('a1', 300, 60), area('a2', 0, 30), area('a3', 0, 0)]);
    });
});

const monday = {
    weekStartDow: 0,
    weekStartDowNext: null,
    weekStartNextFrom: null,
};

describe('InsightsUtil.bars', () => {
    it('gives one bar per day up to 31 days', () => {
        const { barUnit, bars } = util.bars(
            '2026-12-01',
            '2026-12-31',
            monday,
            [session('2026-12-02', 480, 45)],
        );

        expect(barUnit).toBe('day');
        expect(bars).toHaveLength(31);
        expect(bars[1]).toEqual({ start: '2026-12-02', minutes: 45 });
    });

    it("gives one bar per week from the user's week start beyond 31 days", () => {
        const { barUnit, bars } = util.bars(
            '2026-12-02',
            '2027-01-02',
            monday,
            [session('2026-12-02', 480, 45), session('2026-11-30', 480, 99)],
        );

        expect(barUnit).toBe('week');
        expect(bars.map(bar => bar.start)).toEqual([
            '2026-11-30',
            '2026-12-07',
            '2026-12-14',
            '2026-12-21',
            '2026-12-28',
        ]);
        // Sessions come from the period only, so the bar holds what was passed.
        expect(bars[0].minutes).toBe(144);
    });
});

describe('InsightsUtil.recordFrom', () => {
    it.each([
        // The first plan's week, the first day with a session, the expected start.
        [null, null, '2026-12-01'],
        ['2026-11-02', '2026-12-05', '2026-12-01'],
        ['2026-12-14', '2026-12-16', '2026-12-14'],
        ['2026-12-14', '2026-12-10', '2026-12-10'],
        // The record starts after the period.
        ['2027-01-04', null, '2026-12-01'],
    ])('plan %s and session %s give %s', (firstWeekStart, date, expected) => {
        expect(
            util.recordFrom({
                from: '2026-12-01',
                to: '2026-12-30',
                firstWeekStart,
                sessions: date ? [session(date, 480, 60)] : [],
            }),
        ).toBe(expected);
    });
});

describe('InsightsUtil.areaBars', () => {
    it.each([
        ['2026-12-01', '2026-12-14', 'day', 14, '2026-12-14'],
        // The first bar starts on `from`, the others on a Monday.
        ['2026-12-01', '2026-12-15', 'week', 3, '2026-12-14'],
        ['2026-10-01', '2026-12-24', 'week', 13, '2026-12-21'],
        ['2026-09-16', '2026-12-24', 'month', 4, '2026-12-01'],
    ])(
        'from %s to %s has one bar per %s',
        (from, to, unit, count, lastStart) => {
            const bars = util.areaBars(from, to, monday);

            expect(bars.unit).toBe(unit);
            expect(bars.starts).toHaveLength(count);
            expect(bars.starts[0]).toBe(from);
            expect(bars.starts.at(-1)).toBe(lastStart);
        },
    );
});

describe('InsightsUtil.habits', () => {
    // Created Thursday 10 December 2026, 11:00 in Algiers; today is Wednesday the 16th.
    const records = (checkToday: boolean): IHabitsRecords =>
        ({
            habits: [
                { id: 'h1', createdAt: new Date('2026-12-10T10:00:00.000Z') },
            ],
            checks: [
                { habitId: 'h1', localDate: '2026-12-10', late: false },
                { habitId: 'h1', localDate: '2026-12-12', late: true },
                { habitId: 'h1', localDate: '2026-12-01', late: false },
                { habitId: 'h2', localDate: '2026-12-11', late: false },
                ...(checkToday
                    ? [{ habitId: 'h1', localDate: '2026-12-16', late: false }]
                    : []),
            ],
        }) as unknown as IHabitsRecords;

    it('counts days from creation to yesterday while today is open; late counts as done', () => {
        expect(
            util.habits(
                records(false),
                '2026-12-07',
                '2026-12-20',
                '2026-12-16',
                'Africa/Algiers',
            ),
        ).toEqual([
            { habitId: 'h1', daysOnRecord: 6, done: 2, late: 1, ratePct: 33 },
        ]);
    });

    it('counts today once it is done', () => {
        expect(
            util.habits(
                records(true),
                '2026-12-07',
                '2026-12-20',
                '2026-12-16',
                'Africa/Algiers',
            ),
        ).toEqual([
            { habitId: 'h1', daysOnRecord: 7, done: 3, late: 1, ratePct: 43 },
        ]);
    });

    it('has no rate without a day on record', () => {
        expect(
            util.habits(
                records(false),
                '2026-12-01',
                '2026-12-09',
                '2026-12-16',
                'Africa/Algiers',
            )[0],
        ).toMatchObject({ daysOnRecord: 0, ratePct: null });
    });
});

describe('InsightsUtil.observations thresholds', () => {
    it('returns nothing with fewer than 3 sessions', () => {
        expect(
            keys({
                focus: focus(100, 2),
                periods: periods(100, 100),
                habits: [habit('h1', 20, 20, 5)],
            }),
        ).toEqual([]);
    });

    it.each([
        [40, ['periodShare']],
        [39, []],
    ])('periodShare at %i of 100 min: %j', (top, expected) => {
        expect(keys({ periods: periods(top, 100) })).toEqual(expected);
    });

    it.each([
        // planned, logged
        [100, 160, ['planGap']],
        [100, 159, []],
        [300, 210, ['planGap']],
        [300, 211, []],
    ])(
        'planGap with %i planned and %i logged: %j',
        (planned, logged, expected) => {
            expect(
                keys({
                    areas: [area('a1', planned, logged)],
                    planned: [{ areaId: 'a1' }],
                }),
            ).toEqual(expected);
        },
    );

    it('planGap names the widest gap and ignores areas outside the plan', () => {
        const result = util.observations({
            focus: focus(100, 3),
            previous: null,
            periods: periods(0, 0),
            areas: [
                area('a1', 100, 200),
                area('a2', 400, 200),
                area('x', 0, 900),
            ],
            planned: [{ areaId: 'a1' }, { areaId: 'a2' }],
            habits: [],
        });

        expect(result).toEqual([
            {
                key: 'planGap',
                params: {
                    areaId: 'a2',
                    plannedMinutes: 400,
                    loggedMinutes: 200,
                },
            },
        ]);
    });

    it.each([
        [17, 20, ['habitSteady']],
        [16, 19, []],
    ])('habitSteady at %i of %i days: %j', (done, days, expected) => {
        expect(keys({ habits: [habit('h1', done, days)] })).toEqual(expected);
    });

    it.each([
        [59, ['habitSteady', 'habitWeak']],
        [60, ['habitSteady']],
    ])('habitWeak at %i of 100 days: %j', (done, expected) => {
        expect(
            keys({ habits: [habit('h1', 20, 20), habit('h2', done, 100)] }),
        ).toEqual(expected);
    });

    it('marks a lone habit below 60 % as weak', () => {
        expect(keys({ habits: [habit('h1', 2, 5)] })).toEqual(['habitWeak']);
    });

    it('rates only habits with at least 5 days on record', () => {
        expect(keys({ habits: [habit('h1', 0, 4)] })).toEqual([]);
    });

    it.each([
        [3, ['habitLate']],
        [2, []],
    ])('habitLate at %i late days: %j', (late, expected) => {
        expect(keys({ habits: [habit('h1', 3, 4, late)] })).toEqual(expected);
    });

    it.each([
        // previous minutes over 3 sessions against 90 min over 3 now
        [60, 3, ['changeVsPrevious']],
        [63, 3, []],
        [40, 2, []],
    ])(
        'changeVsPrevious against %i min in %i sessions: %j',
        (minutes, sessions, expected) => {
            expect(
                keys({
                    focus: focus(90, 3),
                    previous: focus(minutes, sessions),
                }),
            ).toEqual(expected);
        },
    );

    it('keeps at most 4, in priority order', () => {
        expect(
            keys({
                focus: focus(90, 3),
                previous: focus(30, 3),
                periods: periods(90, 90),
                areas: [area('a1', 300, 0)],
                planned: [{ areaId: 'a1' }],
                habits: [habit('h1', 20, 20), habit('h2', 1, 20, 5)],
            }),
        ).toEqual(['periodShare', 'planGap', 'habitSteady', 'habitWeak']);
    });
});

describe('InsightsUtil.mapDto', () => {
    it('assembles the response from the source, naming archived areas too', () => {
        const dto = util.mapDto({
            tasks: [],
            notes: [],
            goals: [],
            from: '2026-12-14',
            to: '2026-12-20',
            today: '2026-12-16',
            firstWeekStart: '2026-12-14',
            timezone: 'Africa/Algiers',
            calendar: monday,
            sessions: [session('2026-12-14', 480, 60)],
            previousSessions: null,
            days: [day('2026-12-14')],
            planDates: ['2026-12-14'],
            plannedMinutes: [{ areaId: 'a1', minutes: 100 }],
            habits: { habits: [], checks: [] },
            areas: [{ id: 'a1', name: 'Old work', swatch: 'teal' }],
        });

        expect(dto).toMatchObject({
            from: '2026-12-14',
            to: '2026-12-20',
            focus: { minutes: 60, sessions: 1 },
            previous: null,
            areas: [
                { ...area('a1', 100, 60), name: 'Old work', swatch: 'teal' },
            ],
            barUnit: 'day',
            habits: [],
            observations: [],
        });
        expect(dto.bars).toHaveLength(7);
    });

    it('gives each area its time, tasks and days, and the longest days their note, tasks and habits', () => {
        const dto = util.mapDto({
            from: '2026-12-14',
            to: '2026-12-20',
            today: '2026-12-16',
            firstWeekStart: '2026-12-14',
            timezone: 'Africa/Algiers',
            calendar: monday,
            sessions: [
                session('2026-12-14', 480, 60, 'a1', 't1'),
                session('2026-12-14', 600, 30, 'a1', 't1'),
                session('2026-12-14', 960, 45, 'a2'),
                // No plan that day: outside `loggedMinutes`, inside `minutes`.
                session('2026-12-15', 480, 40, 'a1', 't2'),
            ],
            previousSessions: [session('2026-12-07', 480, 50, 'a1')],
            days: [day('2026-12-14'), day('2026-12-15')],
            planDates: ['2026-12-14'],
            plannedMinutes: [{ areaId: 'a1', minutes: 100 }],
            habits: {
                habits: [{ id: 'h1' }, { id: 'h2' }],
                checks: [
                    { habitId: 'h1', localDate: '2026-12-14', late: true },
                    { habitId: 'h2', localDate: '2026-12-13', late: false },
                ],
            } as unknown as IHabitsRecords,
            areas: [
                { id: 'a1', name: 'Work', swatch: 'teal' },
                { id: 'a2', name: 'Study', swatch: 'rose' },
            ],
            tasks: [
                // 23:30 UTC on the 13th is already the 14th in Algiers.
                {
                    id: 't1',
                    title: 'Ship',
                    doneAt: new Date('2026-12-13T23:30:00.000Z'),
                },
                { id: 't2', title: 'Read', doneAt: null },
            ],
            notes: [{ localDate: '2026-12-14', note: 'A good day' }],
            goals: [
                {
                    weekStart: '2026-12-07',
                    goalText: 'Ship it',
                    verdict: 'achieved',
                    taskIds: ['t1', 't2'],
                },
            ],
        });

        expect(dto.focus.longestMinutes).toBe(60);
        expect(dto.areaBarUnit).toBe('day');
        expect(dto.areas[0]).toMatchObject({
            loggedMinutes: 90,
            minutes: 130,
            previousMinutes: 50,
            tasks: [
                { taskId: 't1', title: 'Ship', done: true, minutes: 90 },
                { taskId: 't2', title: 'Read', done: false, minutes: 40 },
            ],
            days: [
                { date: '2026-12-14', minutes: 90, period: 'fajrDhuhr' },
                { date: '2026-12-15', minutes: 40, period: 'fajrDhuhr' },
            ],
            topPeriod: 'fajrDhuhr',
            topWeekday: 0,
        });
        expect(dto.areas[0].bars.map(bar => bar.minutes)).toEqual([90, 40, 0]);
        expect(dto.areas[1]).toMatchObject({
            minutes: 45,
            previousMinutes: 0,
            tasks: [],
        });
        expect(dto.days[0]).toEqual({
            date: '2026-12-14',
            minutes: 135,
            sessions: [
                { areaId: 'a1', period: 'fajrDhuhr', minutes: 90 },
                { areaId: 'a2', period: 'asrMaghrib', minutes: 45 },
            ],
            note: 'A good day',
            tasks: ['Ship'],
            habitIds: ['h1'],
        });
        expect(dto.goals).toEqual([
            {
                weekStart: '2026-12-07',
                goalText: 'Ship it',
                verdict: 'achieved',
                tasks: ['Ship'],
            },
        ]);
    });
});
