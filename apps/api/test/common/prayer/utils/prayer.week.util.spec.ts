import type { Weekday } from '@tis3a/contracts';
import { weekDates, weekStartOf } from '@common/prayer/utils/prayer.week.util';

describe('weekStartOf', () => {
    // 2026-12-09 is a Wednesday; 0 = Monday … 6 = Sunday.
    it.each([
        [0, '2026-12-07'],
        [1, '2026-12-08'],
        [2, '2026-12-09'],
        [3, '2026-12-03'],
        [4, '2026-12-04'],
        [5, '2026-12-05'],
        [6, '2026-12-06'],
    ] as [Weekday, string][])(
        'week-start day %i gives %s for Wednesday 2026-12-09',
        (dow, want) => {
            expect(weekStartOf('2026-12-09', dow)).toBe(want);
        },
    );

    // 2027-01-01 is a Friday: every week start falls in the previous year except Friday's own.
    it.each([
        [0, '2026-12-28'],
        [1, '2026-12-29'],
        [2, '2026-12-30'],
        [3, '2026-12-31'],
        [4, '2027-01-01'],
        [5, '2026-12-26'],
        [6, '2026-12-27'],
    ] as [Weekday, string][])(
        'week-start day %i gives %s across the year boundary',
        (dow, want) => {
            expect(weekStartOf('2027-01-01', dow)).toBe(want);
        },
    );

    it('steps back over a leap day', () => {
        expect(weekStartOf('2028-03-01', 0)).toBe('2028-02-28');
    });

    it.each(['', 'abc', '2026-02-30', '2026-13-01', '26-12-09'])(
        'returns null for %j',
        value => {
            expect(weekStartOf(value, 0)).toBeNull();
        },
    );
});

describe('weekDates', () => {
    it('returns seven consecutive dates', () => {
        expect(weekDates('2026-12-28')).toEqual([
            '2026-12-28',
            '2026-12-29',
            '2026-12-30',
            '2026-12-31',
            '2027-01-01',
            '2027-01-02',
            '2027-01-03',
        ]);
    });

    it('crosses a leap day', () => {
        expect(weekDates('2028-02-28')).toEqual([
            '2028-02-28',
            '2028-02-29',
            '2028-03-01',
            '2028-03-02',
            '2028-03-03',
            '2028-03-04',
            '2028-03-05',
        ]);
    });

    it('returns null for text that is not a real date', () => {
        expect(weekDates('2026-02-30')).toBeNull();
    });
});
