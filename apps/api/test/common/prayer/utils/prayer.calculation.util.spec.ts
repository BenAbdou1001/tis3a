import { CALC_METHODS } from '@tis3a/contracts';
import {
    calculationParameters,
    calendarDay,
    isValidCoordinates,
    isValidSettings,
    isValidTimezone,
    usableMinutes,
} from '@common/prayer/utils/prayer.calculation.util';

describe('calculationParameters', () => {
    it.each([
        ['isna', 'NorthAmerica', 15, 15],
        ['mwl', 'MuslimWorldLeague', 18, 17],
        ['egyptian', 'Egyptian', 19.5, 17.5],
        ['umm_al_qura', 'UmmAlQura', 18.5, 0],
        ['karachi', 'Karachi', 18, 18],
        ['dubai', 'Dubai', 18.2, 18.2],
        ['kuwait', 'Kuwait', 18, 17.5],
        ['qatar', 'Qatar', 18, 0],
        ['singapore', 'Singapore', 20, 18],
        ['turkey', 'Turkey', 18, 17],
        ['tehran', 'Tehran', 17.7, 14],
        ['moonsighting', 'MoonsightingCommittee', 18, 18],
        ['algeria', 'Other', 18, 17],
    ] as const)('maps %s to %s', (method, adhanMethod, fajr, isha) => {
        const params = calculationParameters(
            method,
            'shafi',
            'middle_of_the_night',
        );
        expect(params.method).toBe(adhanMethod);
        expect(params.fajrAngle).toBe(fajr);
        expect(params.ishaAngle).toBe(isha);
    });

    it('covers every calculation method of the contracts', () => {
        for (const method of CALC_METHODS) {
            expect(() =>
                calculationParameters(method, 'shafi', 'middle_of_the_night'),
            ).not.toThrow();
        }
    });

    it.each([
        ['middle_of_the_night', 'middleofthenight'],
        ['seventh_of_the_night', 'seventhofthenight'],
        ['twilight_angle', 'twilightangle'],
    ] as const)('maps the %s rule', (rule, expected) => {
        expect(
            calculationParameters('isna', 'shafi', rule).highLatitudeRule,
        ).toBe(expected);
    });

    it.each(['shafi', 'hanafi'] as const)('maps the %s madhab', madhab => {
        expect(
            calculationParameters('isna', madhab, 'middle_of_the_night').madhab,
        ).toBe(madhab);
    });
});

describe('calendarDay', () => {
    it('returns the date at noon in the process zone', () => {
        const day = calendarDay('2026-06-21');
        expect(day?.getFullYear()).toBe(2026);
        expect(day?.getMonth()).toBe(5);
        expect(day?.getDate()).toBe(21);
    });

    it.each(['2026-02-30', '2026-13-01', '21/06/2026', '', '2026-6-21'])(
        'returns null for %j',
        value => {
            expect(calendarDay(value)).toBeNull();
        },
    );
});

describe('isValidCoordinates', () => {
    it.each([
        [0, 0, true],
        [90, 180, true],
        [-90, -180, true],
        [90.1, 0, false],
        [0, 180.1, false],
        [Number.NaN, 0, false],
        [0, Number.POSITIVE_INFINITY, false],
    ])('(%s, %s) is %s', (lat, lng, expected) => {
        expect(isValidCoordinates(lat, lng)).toBe(expected);
    });
});

describe('isValidTimezone', () => {
    it.each([
        ['Africa/Algiers', true],
        ['UTC', true],
        ['Mars/Base', false],
        ['', false],
    ])('%j is %s', (timezone, expected) => {
        expect(isValidTimezone(timezone)).toBe(expected);
    });
});

describe('usableMinutes', () => {
    const at = (value: string) => new Date(`2026-06-21T${value}:00Z`);
    const day = {
        fajr: at('03:00'),
        dhuhr: at('11:00'),
        asr: at('15:00'),
        maghrib: at('19:00'),
        isha: at('20:30'),
    };

    it('returns local minutes for an ascending day', () => {
        expect(usableMinutes(day, 'UTC')).toEqual({
            fajr: 180,
            dhuhr: 660,
            asr: 900,
            maghrib: 1140,
            isha: 1230,
        });
        expect(usableMinutes(day, 'Africa/Algiers')?.fajr).toBe(240);
    });

    it('refuses an invalid instant', () => {
        expect(
            usableMinutes({ ...day, fajr: new Date(Number.NaN) }, 'UTC'),
        ).toBeNull();
    });

    it('refuses an Isha after local midnight', () => {
        expect(
            usableMinutes({ ...day, isha: at('23:30') }, 'Africa/Algiers'),
        ).toBeNull();
    });

    it('refuses a Fajr on the evening before', () => {
        const fajr = new Date('2026-06-20T22:30:00Z');
        expect(usableMinutes({ ...day, fajr }, 'UTC')).toBeNull();
    });
});

describe('isValidSettings', () => {
    it('accepts stored values', () => {
        expect(isValidSettings('isna', 'shafi', 'middle_of_the_night')).toBe(
            true,
        );
    });

    it.each([
        ['nope', 'shafi', 'middle_of_the_night'],
        ['isna', 'nope', 'middle_of_the_night'],
        ['isna', 'shafi', 'nope'],
        ['toString', 'shafi', 'middle_of_the_night'],
    ])('refuses (%s, %s, %s)', (method, madhab, rule) => {
        expect(isValidSettings(method, madhab, rule)).toBe(false);
    });
});
