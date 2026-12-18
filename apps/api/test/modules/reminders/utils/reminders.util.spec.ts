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
            mutedUntil: null,
        });
        expect(
            util.mapSettings({
                userId: 'u1',
                enabled: true,
                fajr: true,
                dhuhr: true,
                asr: true,
                maghrib: true,
                isha: true,
                leadMinutes: 15,
                mutedUntil: new Date('2026-06-22T03:00:00Z'),
                updatedAt: new Date(),
            }).mutedUntil,
        ).toBe('2026-06-22T03:00:00.000Z');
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

    it('counts the next date in UTC, across months, years and a DST change', () => {
        expect(util.nextDate('2026-03-28')).toBe('2026-03-29');
        expect(util.nextDate('2026-03-31')).toBe('2026-04-01');
        expect(util.nextDate('2026-12-31')).toBe('2027-01-01');
        expect(util.nextDate('2028-02-28')).toBe('2028-02-29');
    });

    it('makes a reminder due lead minutes early, and a 0-minute one a send interval early', () => {
        const prayer = new Date('2026-06-21T12:00:00Z');

        expect(util.dueAt(prayer, 15)).toEqual(
            new Date('2026-06-21T11:45:00Z'),
        );
        expect(util.dueAt(prayer, 0)).toEqual(new Date('2026-06-21T11:59:30Z'));
    });

    describe('planDeliveries', () => {
        const at = (iso: string) => new Date(iso);
        const day = (date: string, hour: number) => ({
            date,
            times: {
                instants: {
                    fajr: at(`${date}T0${hour}:00:00Z`),
                    dhuhr: at(`${date}T12:00:00Z`),
                    asr: at(`${date}T15:30:00Z`),
                    maghrib: at(`${date}T18:45:00Z`),
                    isha: at(`${date}T20:10:00Z`),
                },
                minutes: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
                adjusted: false,
            },
        });
        const settings = {
            userId: 'u1',
            enabled: true,
            fajr: true,
            dhuhr: true,
            asr: false,
            maghrib: true,
            isha: true,
            leadMinutes: 15,
            mutedUntil: null,
            updatedAt: new Date(),
        };

        it('plans each enabled prayer still ahead, due lead minutes before it', () => {
            const plans = util.planDeliveries(
                settings,
                [day('2026-06-21', 4), day('2026-06-22', 4)],
                at('2026-06-21T13:00:00Z'),
            );

            expect(plans.map(p => `${p.localDate} ${p.prayer}`)).toEqual([
                '2026-06-21 maghrib',
                '2026-06-21 isha',
                '2026-06-22 fajr',
                '2026-06-22 dhuhr',
                '2026-06-22 maghrib',
                '2026-06-22 isha',
            ]);
            expect(plans[0]?.dueAt).toEqual(at('2026-06-21T18:30:00Z'));
        });

        it('plans a prayer whose reminder time has come but whose time has not', () => {
            const plans = util.planDeliveries(
                { ...settings, leadMinutes: 30 },
                [day('2026-06-21', 4)],
                at('2026-06-21T11:50:00Z'),
            );

            expect(plans[0]).toEqual({
                localDate: '2026-06-21',
                prayer: 'dhuhr',
                dueAt: at('2026-06-21T11:30:00Z'),
            });
        });
    });

    it('builds the payload: Arabic name, local HH:MM, opens /today, no actions', () => {
        expect(util.payload('fajr', 4 * 60 + 7)).toEqual({
            title: 'الفجر',
            body: 'الفجر 04:07',
            url: '/today',
        });
        expect(util.payload('isha', 20 * 60 + 45).body).toBe('العشاء 20:45');
    });

    it('adds pause and stop with one token each when given tokens', () => {
        const actionTokens = { pause: 'pause.p', stop: 'stop.s' };

        expect(util.payload('asr', 930, actionTokens)).toEqual({
            title: 'العصر',
            body: 'العصر 15:30',
            url: '/today',
            actions: ['pause', 'stop'],
            actionTokens,
        });
    });

    it('maps the due reminder to the wire, and null to null', () => {
        expect(
            util.mapDue({
                prayer: 'maghrib',
                at: new Date('2026-06-21T18:45:00Z'),
                minutesTo: 3,
            }),
        ).toEqual({
            prayer: 'maghrib',
            at: '2026-06-21T18:45:00.000Z',
            minutesTo: 3,
        });
        expect(util.mapDue(null)).toBeNull();
    });
});
