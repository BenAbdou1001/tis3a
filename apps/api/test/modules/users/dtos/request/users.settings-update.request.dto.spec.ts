import { UsersSettingsUpdateRequestSchema as schema } from '@modules/users/dtos/request/users.settings-update.request.dto';

const location = {
    lat: 36.7538299,
    lng: 3.0588451,
    city: 'Algiers',
    countryCode: 'DZ',
    timezone: 'Africa/Algiers',
};

describe('UsersSettingsUpdateRequestSchema', () => {
    it('accepts an empty body and every field together', () => {
        expect(schema.safeParse({}).success).toBe(true);
        expect(
            schema.safeParse({
                location,
                calcMethod: 'mwl',
                madhab: 'hanafi',
                highLatRule: 'twilight_angle',
                prayerOffsets: {
                    fajr: -30,
                    dhuhr: 0,
                    asr: 0,
                    maghrib: 5,
                    isha: 30,
                },
                daysOff: [4, 5],
                weekStartDow: 6,
                weeklyTargetMinutes: 1140,
                theme: 'dark',
            }).success,
        ).toBe(true);
    });

    it('rounds coordinates to 5 decimals', () => {
        const parsed = schema.parse({ location });

        expect(parsed.location).toMatchObject({ lat: 36.75383, lng: 3.05885 });
    });

    it.each([
        [
            'an invalid zone',
            { location: { ...location, timezone: 'Mars/Base' } },
        ],
        ['a partial location', { location: { lat: 1, lng: 1 } }],
        ['a lat out of range', { location: { ...location, lat: 91 } }],
        [
            'a lower-case country',
            { location: { ...location, countryCode: 'dz' } },
        ],
        ['an unknown method', { calcMethod: 'nope' }],
        [
            'minutes beyond the limit',
            {
                prayerOffsets: {
                    fajr: 31,
                    dhuhr: 0,
                    asr: 0,
                    maghrib: 0,
                    isha: 0,
                },
            },
        ],
        ['minutes of some prayers only', { prayerOffsets: { fajr: 1 } }],
        ['a day off twice', { daysOff: [4, 4] }],
        ['a week without a working day', { daysOff: [0, 1, 2, 3, 4, 5, 6] }],
        ['an unknown day off', { daysOff: [7] }],
        ['week start 7', { weekStartDow: 7 }],
        ['week start 1.5', { weekStartDow: 1.5 }],
        ['a target below 60', { weeklyTargetMinutes: 30 }],
        ['a target above 4200', { weeklyTargetMinutes: 4230 }],
        ['a target off the 30 step', { weeklyTargetMinutes: 100 }],
        ['an unknown key', { onboarded: true }],
    ])('refuses %s', (_name, body) => {
        expect(schema.safeParse(body).success).toBe(false);
    });

    it('accepts the target bounds', () => {
        expect(schema.safeParse({ weeklyTargetMinutes: 60 }).success).toBe(
            true,
        );
        expect(schema.safeParse({ weeklyTargetMinutes: 4200 }).success).toBe(
            true,
        );
    });
});
