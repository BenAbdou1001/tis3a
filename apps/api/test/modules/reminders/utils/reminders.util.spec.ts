import { RemindersUtil } from '@modules/reminders/utils/reminders.util';

describe('RemindersUtil', () => {
    const util = new RemindersUtil();

    it('maps a row to the wire shape', () => {
        expect(
            util.mapSettings({
                userId: 'u1',
                enabled: true,
                fajr: true,
                dhuhr: false,
                asr: true,
                maghrib: true,
                isha: false,
                leadMinutes: 10,
                mutedUntil: null,
                updatedAt: new Date(),
            }),
        ).toEqual({
            enabled: true,
            prayers: {
                fajr: true,
                dhuhr: false,
                asr: true,
                maghrib: true,
                isha: false,
            },
            leadMinutes: 10,
        });
    });

    it('flattens a change into columns and skips what is missing', () => {
        expect(
            util.toSettingsChange({ prayers: { asr: false }, leadMinutes: 0 }),
        ).toEqual({ asr: false, leadMinutes: 0 });
        expect(util.toSettingsChange({})).toEqual({});
        expect(util.toSettingsChange({ enabled: false })).toEqual({
            enabled: false,
        });
    });

    it('turns a subscription into the stored columns and caps the user agent', () => {
        const long = 'x'.repeat(400);

        expect(
            util.toSubscriptionInput(
                {
                    kind: 'webpush',
                    endpoint: 'https://fcm.googleapis.com/fcm/send/a',
                    keys: { p256dh: 'p', auth: 'a' },
                },
                long,
            ),
        ).toEqual({
            kind: 'webpush',
            endpoint: 'https://fcm.googleapis.com/fcm/send/a',
            p256dh: 'p',
            auth: 'a',
            userAgent: 'x'.repeat(255),
        });
        expect(
            util.toSubscriptionInput(
                { kind: 'expo', token: 'ExponentPushToken[a]' },
                undefined,
            ),
        ).toEqual({
            kind: 'expo',
            endpoint: 'ExponentPushToken[a]',
            p256dh: null,
            auth: null,
            userAgent: null,
        });
    });
});
