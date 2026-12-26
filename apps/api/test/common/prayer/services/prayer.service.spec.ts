import { HttpStatus } from '@nestjs/common';
import { CALC_METHODS, PRAYERS } from '@tis3a/contracts';
import type { IPrayerTimesInput } from '@common/prayer/interfaces/prayer.interface';
import { PrayerCalculationFailedException } from '@common/prayer/exceptions/prayer.calculation-failed.exception';
import { PrayerDateInvalidException } from '@common/prayer/exceptions/prayer.date-invalid.exception';
import { PrayerLocationMissingException } from '@common/prayer/exceptions/prayer.location-missing.exception';
import { PrayerService } from '@common/prayer/services/prayer.service';

const hm = (value: string): number => {
    const [h, m] = value.split(':').map(Number);
    return h * 60 + m;
};

const base: IPrayerTimesInput = {
    lat: 36.7538,
    lng: 3.0588,
    date: '2026-06-21',
    timezone: 'Africa/Algiers',
    method: 'isna',
    madhab: 'shafi',
    highLatRule: 'middle_of_the_night',
};

/** Local times from an independent implementation (Aladhan API, fetched once, never at runtime). */
const FIXTURES = [
    {
        name: 'Algiers, ISNA, 2026-06-21',
        input: base,
        times: ['03:59', '12:50', '16:41', '20:10', '21:40'],
        adjusted: false,
    },
    {
        name: 'Algiers, ISNA, 2026-12-21',
        input: { ...base, date: '2026-12-21' },
        times: ['06:39', '12:46', '15:17', '17:35', '18:52'],
        adjusted: false,
    },
    {
        name: 'London, MWL, 2026-06-21 (1/7 night, Isha is past midnight at 1/2)',
        input: {
            ...base,
            lat: 51.5072,
            lng: -0.1276,
            timezone: 'Europe/London',
            method: 'mwl',
        },
        times: ['03:40', '13:02', '17:25', '21:22', '22:25'],
        adjusted: true,
    },
    {
        name: 'Oslo, MWL, 2026-06-21 (1/7 night, Isha is past midnight at 1/2)',
        input: {
            ...base,
            lat: 59.9139,
            lng: 10.7522,
            timezone: 'Europe/Oslo',
            method: 'mwl',
        },
        times: ['03:10', '13:19', '18:00', '22:44', '23:28'],
        adjusted: true,
    },
    {
        name: 'London, MWL, 2026-12-21',
        input: {
            ...base,
            lat: 51.5072,
            lng: -0.1276,
            date: '2026-12-21',
            timezone: 'Europe/London',
            method: 'mwl',
        },
        times: ['05:59', '11:59', '13:38', '15:53', '17:51'],
        adjusted: false,
    },
    {
        name: 'Oslo, MWL, 2026-12-21',
        input: {
            ...base,
            lat: 59.9139,
            lng: 10.7522,
            date: '2026-12-21',
            timezone: 'Europe/Oslo',
            method: 'mwl',
        },
        times: ['06:32', '12:15', '13:07', '15:12', '17:49'],
        adjusted: false,
    },
] satisfies {
    name: string;
    input: IPrayerTimesInput;
    times: string[];
    adjusted: boolean;
}[];

describe('PrayerService.times', () => {
    const service = new PrayerService();

    it.each(FIXTURES)(
        '$name is within 1 minute of the reference',
        ({ input, times, adjusted }) => {
            const result = service.times(input);
            PRAYERS.forEach((prayer, i) => {
                expect(
                    Math.abs(result.minutes[prayer] - hm(times[i])),
                    prayer,
                ).toBeLessThanOrEqual(1);
            });
            expect(result.adjusted).toBe(adjusted);
        },
    );

    it('returns the same minutes as the instants read in the local zone', () => {
        const { instants, minutes } = service.times(FIXTURES[0].input);
        const format = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Africa/Algiers',
            hourCycle: 'h23',
            hour: '2-digit',
            minute: '2-digit',
        });
        PRAYERS.forEach(prayer => {
            expect(minutes[prayer]).toBe(hm(format.format(instants[prayer])));
        });
    });

    it('gives five ordered times on Oslo, 21 June, flagged adjusted', () => {
        const { instants, minutes, adjusted } = service.times(
            FIXTURES[3].input,
        );
        const ordered = PRAYERS.map(prayer => instants[prayer].getTime());
        expect(ordered).toEqual([...ordered].sort((a, b) => a - b));
        expect(new Set(ordered).size).toBe(5);
        expect(minutes.isha).toBeLessThan(1440);
        expect(adjusted).toBe(true);
    });

    it('is deterministic', () => {
        const input = FIXTURES[2].input;
        expect(service.times(input)).toEqual(service.times(input));
    });

    it('does not depend on the process time zone', () => {
        const expected = service.times(base);
        const before = process.env.TZ;
        process.env.TZ = 'Pacific/Auckland';
        try {
            expect(service.times(base)).toEqual(expected);
        } finally {
            if (before === undefined) {
                delete process.env.TZ;
            } else {
                process.env.TZ = before;
            }
        }
    });

    it('does not flag a rule that already gives a usable day', () => {
        const result = service.times({
            ...FIXTURES[3].input,
            highLatRule: 'seventh_of_the_night',
        });
        expect(result.adjusted).toBe(false);
        expect(result.minutes.isha).toBeLessThan(1440);
    });

    it('falls back from the twilight angle rule too', () => {
        const result = service.times({
            ...FIXTURES[3].input,
            highLatRule: 'twilight_angle',
        });
        expect(result.adjusted).toBe(true);
    });

    it('puts Asr later for the Hanafi madhab', () => {
        const shafi = service.times(base);
        const hanafi = service.times({ ...base, madhab: 'hanafi' });
        expect(hanafi.minutes.asr).toBeGreaterThan(shafi.minutes.asr);
        expect(hanafi.minutes.dhuhr).toBe(shafi.minutes.dhuhr);
    });

    it('uses 18° and 17° for the algeria method', () => {
        const algeria = service.times({ ...base, method: 'algeria' });
        const mwl = service.times({ ...base, method: 'mwl' });
        // MWL is 18° / 17°: same angles, same Fajr and Isha.
        expect(algeria.minutes.fajr).toBe(mwl.minutes.fajr);
        expect(algeria.minutes.isha).toBe(mwl.minutes.isha);
    });

    it.each(CALC_METHODS)('computes five ordered times with %s', method => {
        const { minutes } = service.times({ ...base, method });
        const values = PRAYERS.map(prayer => minutes[prayer]);
        expect(values).toEqual([...values].sort((a, b) => a - b));
    });

    describe('refuses', () => {
        it.each([
            ['no latitude', { lat: null }],
            ['no longitude', { lng: null }],
            ['an undefined latitude', { lat: undefined }],
        ])('%s with PrayerLocationMissingException', (_name, patch) => {
            expect(() => service.times({ ...base, ...patch })).toThrow(
                PrayerLocationMissingException,
            );
        });

        it.each([
            ['a latitude above 90', { lat: 91 }],
            ['a longitude below -180', { lng: -181 }],
            ['a non-finite latitude', { lat: Number.NaN }],
            ['an unknown method', { method: 'nope' }],
            ['an unknown madhab', { madhab: 'nope' }],
            ['an unknown high-latitude rule', { highLatRule: 'nope' }],
            ['an unknown time zone', { timezone: 'Mars/Base' }],
            ['an impossible date', { date: '2026-02-30' }],
            ['a malformed date', { date: '21/06/2026' }],
            [
                'a place with no sunrise (polar night)',
                {
                    lat: 78.2232,
                    lng: 15.6267,
                    date: '2026-12-21',
                    timezone: 'Arctic/Longyearbyen',
                },
            ],
            [
                'a place with no sunset (midnight sun)',
                {
                    lat: 78.2232,
                    lng: 15.6267,
                    date: '2026-06-21',
                    timezone: 'Arctic/Longyearbyen',
                },
            ],
        ])('%s with PrayerCalculationFailedException', (_name, patch) => {
            expect(() =>
                service.times({ ...base, ...patch } as IPrayerTimesInput),
            ).toThrow(PrayerCalculationFailedException);
        });
    });

    describe('week helpers', () => {
        const monday = {
            weekStartDow: 0,
            weekStartDowNext: null,
            weekStartNextFrom: null,
        };
        // Monday weeks until Saturday 2026-12-26, Saturday weeks from it.
        const changing = {
            weekStartDow: 0,
            weekStartDowNext: 5,
            weekStartNextFrom: '2026-12-26',
        };

        it('align a date to its seven-day week', () => {
            expect(service.weekOf('2026-12-09', monday)).toEqual({
                start: '2026-12-07',
                end: '2026-12-13',
            });
        });

        it('end the last week before a week-start change the day before it applies', () => {
            expect(service.weekOf('2026-12-16', changing)).toEqual({
                start: '2026-12-14',
                end: '2026-12-20',
            });
            expect(service.weekOf('2026-12-23', changing)).toEqual({
                start: '2026-12-21',
                end: '2026-12-25',
            });
            expect(service.weekOf('2026-12-26', changing)).toEqual({
                start: '2026-12-26',
                end: '2027-01-01',
            });
        });

        it('step to the adjacent week, a short one too', () => {
            const planned = service.weekOf('2026-12-14', changing);

            expect(service.adjacentWeek(planned, changing, 1).start).toBe(
                '2026-12-21',
            );
            expect(
                service.adjacentWeek(
                    service.weekOf('2026-12-26', changing),
                    changing,
                    -1,
                ).start,
            ).toBe('2026-12-21');
        });

        it('refuse text that is not a real date', () => {
            expect(() => service.weekOf('2026-02-30', monday)).toThrow(
                PrayerDateInvalidException,
            );
        });
    });

    it('documents the status codes of both exceptions', () => {
        const missing = new PrayerLocationMissingException();
        expect(missing).toMatchObject({
            module: 'prayer',
            statusCode: 50400,
            statusCodeKey: 'locationMissing',
            httpStatus: HttpStatus.UNPROCESSABLE_ENTITY,
        });
        const failed = new PrayerCalculationFailedException();
        expect(failed).toMatchObject({
            module: 'prayer',
            statusCode: 50401,
            statusCodeKey: 'calculationFailed',
            httpStatus: HttpStatus.UNPROCESSABLE_ENTITY,
        });
    });

    it('leaves out the minutes that would break the day', () => {
        const service = new PrayerService();
        const oslo = {
            ...base,
            lat: 59.9139,
            lng: 10.7522,
            timezone: 'Europe/Oslo',
            method: 'mwl' as const,
            highLatRule: 'seventh_of_the_night' as const,
        };
        const offsets = { fajr: 2, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };

        expect(service.times({ ...oslo, offsets }).minutes.fajr).toBe(
            service.times(oslo).minutes.fajr + 2,
        );
        // Isha is at 23:28: 32 minutes later is the next day.
        expect(
            service.times({
                ...oslo,
                offsets: { ...offsets, isha: 32 },
            }).minutes,
        ).toEqual(service.times(oslo).minutes);
    });
});
