import { BLOCKS } from '@tis3a/contracts';
import type { Block, BlockType } from '@tis3a/contracts';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import type { IHabitCheck } from '@modules/habits/interfaces/habits.interface';
import { HabitsUtil } from '@modules/habits/utils/habits.util';

const cal = (weekStartDow: number) => ({
    weekStartDow,
    weekStartDowNext: null,
    weekStartNextFrom: null,
});

describe('HabitsUtil', () => {
    const util = new HabitsUtil();
    const types = Object.fromEntries(
        BLOCKS.map(block => [block, 'focus']),
    ) as Record<Block, BlockType>;
    // Fajr 06:00, Dhuhr 12:30, Asr 15:30, Maghrib 18:00, Isha 19:00.
    const day = blocksForDay(
        { fajr: 360, dhuhr: 750, asr: 930, maghrib: 1080, isha: 1140 },
        types,
    );

    describe('habitWindow', () => {
        it('ends a before-block habit at the prayer', () => {
            expect(util.habitWindow('before_asr', 60, day)).toEqual({
                block: 'before_asr',
                startMinute: 870,
                endMinute: 930,
                moved: false,
            });
        });

        it('starts an after-block habit with the block', () => {
            const after = day.find(block => block.name === 'after_fajr');

            expect(util.habitWindow('after_fajr', 30, day)).toMatchObject({
                startMinute: after?.startMinute,
                endMinute: (after?.startMinute ?? 0) + 30,
            });
        });

        it('caps the length to the block', () => {
            const before = day.find(block => block.name === 'before_asr');
            const window = util.habitWindow('before_asr', 90, day);

            expect(window.endMinute - window.startMinute).toBe(
                before?.durationMinutes,
            );
        });

        it('moves a habit of a dropped block across the prayer gap and flags it', () => {
            // Maghrib to Isha is 60 minutes: the before_isha share (24) is under 30, so it is dropped.
            expect(
                day.find(block => block.name === 'before_isha')?.exists,
            ).toBe(false);

            expect(util.habitWindow('before_isha', 30, day)).toEqual({
                block: 'after_maghrib',
                startMinute: 1110,
                endMinute: 1140,
                moved: true,
            });
        });
    });

    describe('status', () => {
        const window = {
            block: 'before_asr' as const,
            startMinute: 870,
            endMinute: 930,
            moved: false,
        };
        const check = (late: boolean) => ({ late }) as IHabitCheck;

        it.each([
            [869, undefined, 'upcoming'],
            [870, undefined, 'now'],
            [930, undefined, 'missed'],
            [900, check(false), 'done'],
            [1000, check(true), 'late'],
        ] as const)('at minute %i is %s', (minute, done, status) => {
            expect(util.status(window, minute, done)).toBe(status);
        });
    });

    it('maps a habit to its DTO with the window in HH:MM', () => {
        const at = new Date('2026-12-19T10:00:00.000Z');

        expect(
            util.mapDto({
                id: 'h1',
                userId: 'u1',
                name: 'Quran',
                swatch: 'teal',
                block: 'before_asr',
                minutes: 60,
                position: 0,
                archivedAt: null,
                startsOn: null,
                createdAt: at,
                updatedAt: at,
                window: {
                    block: 'before_asr',
                    startMinute: 870,
                    endMinute: 930,
                    moved: false,
                },
                status: 'now',
                streak: {
                    current: 2,
                    best: 5,
                    restDayUsedThisWeek: false,
                    consistency: 0.5,
                },
                week: [],
                slipping: false,
            }),
        ).toEqual({
            id: 'h1',
            name: 'Quran',
            swatch: 'teal',
            block: 'before_asr',
            minutes: 60,
            position: 0,
            window: {
                block: 'before_asr',
                start: '14:30',
                end: '15:30',
                moved: false,
            },
            status: 'now',
            streak: {
                current: 2,
                best: 5,
                restDayUsedThisWeek: false,
                consistency: 0.5,
            },
            week: [],
            slipping: false,
        });
    });

    describe('streaks', () => {
        // 2026-12-14 is a Monday; weekStartDow 0 = Monday, 5 = Saturday.
        const done = (...dates: string[]) =>
            dates.map(
                date => ({ localDate: date, late: false }) as IHabitCheck,
            );

        it('forgives one miss in a week as a rest day that adds nothing', () => {
            // Mon done, Tue missed, Wed done, today Thu not done yet.
            const result = util.streaks(
                done('2026-12-14', '2026-12-16'),
                '2026-12-17',
                cal(0),
                '2026-12-14',
            );

            expect(result).toMatchObject({
                current: 2,
                best: 2,
                restDayUsedThisWeek: true,
            });
            expect(result.days.map(day => day.forgiven)).toEqual([
                false,
                true,
                false,
                false,
            ]);
        });

        it('ends the streak at the earlier miss on a second miss in the same week', () => {
            // Mon done, Tue missed, Wed missed, Thu done.
            const result = util.streaks(
                done('2026-12-14', '2026-12-17'),
                '2026-12-17',
                cal(0),
                '2026-12-14',
            );

            expect(result.current).toBe(1);
            expect(result.best).toBe(1);
        });

        it('forgives the latest miss of the week and ends at the earlier one', () => {
            // Mon missed, Tue and Wed done, Thu missed, Fri and Sat (today) done.
            const result = util.streaks(
                done('2026-12-15', '2026-12-16', '2026-12-18', '2026-12-19'),
                '2026-12-19',
                cal(0),
                '2026-12-14',
            );

            expect(result.current).toBe(4);
            expect(
                util
                    .week(result.days, '2026-12-19', cal(0))
                    .map(day => day.state),
            ).toEqual([
                'missed',
                'done',
                'done',
                'rest',
                'done',
                'done',
                'ahead',
            ]);
        });

        it('groups misses by the user week: a Saturday start splits Fri and Sat', () => {
            // Created Thu 10th. Misses Fri 11th and Sat 12th; done Sun 13th and Mon 14th; today Mon.
            const dates = done('2026-12-10', '2026-12-13', '2026-12-14');

            // Monday weeks: Fri and Sat are in one week, so the second miss ends the streak (Sun, Mon count).
            expect(
                util.streaks(dates, '2026-12-14', cal(0), '2026-12-10').current,
            ).toBe(2);
            // Saturday weeks: Fri ends one week, Sat starts the next; each is forgiven.
            expect(
                util.streaks(dates, '2026-12-14', cal(5), '2026-12-10').current,
            ).toBe(3);
        });

        it('does not count today as a miss before it is done', () => {
            const result = util.streaks(
                done('2026-12-14'),
                '2026-12-15',
                cal(0),
                '2026-12-14',
            );

            expect(result).toMatchObject({
                current: 1,
                restDayUsedThisWeek: false,
                consistency: 1,
            });
        });

        it('reads consistency from the first check-off; none gives 0', () => {
            // Created Mon, first check Tue, missed Wed, done Thu (today).
            expect(
                util.streaks(
                    done('2026-12-15', '2026-12-17'),
                    '2026-12-17',
                    cal(0),
                    '2026-12-14',
                ).consistency,
            ).toBeCloseTo(2 / 3);
            expect(
                util.streaks([], '2026-12-17', cal(0), '2026-12-14'),
            ).toMatchObject({ current: 0, best: 0, consistency: 0 });
        });

        it('starts the record today when a zone change puts the creation date after it', () => {
            const result = util.streaks([], '2026-12-18', cal(0), '2026-12-19');

            expect(result.days.map(day => day.date)).toEqual(['2026-12-18']);
            expect(util.week(result.days, '2026-12-18', cal(0))[4].state).toBe(
                'today',
            );
        });

        it('keeps the best run after the streak ended', () => {
            const result = util.streaks(
                done('2026-12-07', '2026-12-08', '2026-12-09', '2026-12-17'),
                '2026-12-17',
                cal(0),
                '2026-12-07',
            );

            expect(result.best).toBe(3);
            expect(result.current).toBe(1);
        });
    });

    it('lists the 7 days of the user week with their state', () => {
        const { days } = util.streaks(
            [
                { localDate: '2026-12-15', late: false },
                { localDate: '2026-12-16', late: true },
            ] as IHabitCheck[],
            '2026-12-18',
            cal(0),
            '2026-12-15',
        );

        expect(
            util.week(days, '2026-12-18', cal(0)).map(day => day.state),
        ).toEqual(['none', 'done', 'late', 'rest', 'today', 'ahead', 'ahead']);
    });

    it('lists only the days of the short week before a week-start change (A1.8 FR-04)', () => {
        const changing = {
            weekStartDow: 0,
            weekStartDowNext: 5,
            weekStartNextFrom: '2026-12-26',
        };
        const { days } = util.streaks([], '2026-12-23', changing, '2026-12-21');

        expect(
            util.week(days, '2026-12-23', changing).map(day => day.date),
        ).toEqual([
            '2026-12-21',
            '2026-12-22',
            '2026-12-23',
            '2026-12-24',
            '2026-12-25',
        ]);
    });

    it('is slipping with 3 late checks in 7 days, not over 8', () => {
        const late = (...dates: string[]) =>
            dates.map(date => ({ localDate: date, late: true }) as IHabitCheck);

        expect(
            util.slipping(
                late('2026-12-12', '2026-12-15', '2026-12-18'),
                '2026-12-18',
            ),
        ).toBe(true);
        expect(
            util.slipping(
                late('2026-12-11', '2026-12-15', '2026-12-18'),
                '2026-12-18',
            ),
        ).toBe(false);
    });

    it('gives 365 days of history ending today, empty before the habit existed', () => {
        const { days } = util.streaks(
            [{ localDate: '2026-12-17', late: true }] as IHabitCheck[],
            '2026-12-18',
            cal(0),
            '2026-12-16',
        );

        const history = util.history(days, '2026-12-18');

        expect(history).toHaveLength(365);
        expect(history[0].date).toBe('2025-12-19');
        expect(history.slice(-3)).toEqual([
            {
                date: '2026-12-16',
                done: false,
                late: false,
                streakAtDate: 0,
                forgiven: true,
            },
            {
                date: '2026-12-17',
                done: true,
                late: true,
                streakAtDate: 1,
                forgiven: false,
            },
            {
                date: '2026-12-18',
                done: false,
                late: false,
                streakAtDate: 1,
                forgiven: false,
            },
        ]);
        expect(history[0]).toMatchObject({ done: false, streakAtDate: 0 });
    });
});
