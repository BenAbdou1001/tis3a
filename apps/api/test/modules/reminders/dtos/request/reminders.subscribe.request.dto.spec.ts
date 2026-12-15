import { RemindersSubscribeRequestSchema } from '@modules/reminders/dtos/request/reminders.subscribe.request.dto';

describe('RemindersSubscribeRequestSchema', () => {
    const parse = (body: unknown) =>
        RemindersSubscribeRequestSchema.safeParse(body).success;

    it('accepts a web push subscription and an Expo token', () => {
        expect(
            parse({
                kind: 'webpush',
                endpoint: 'https://fcm.googleapis.com/fcm/send/a',
                keys: { p256dh: 'p', auth: 'a' },
            }),
        ).toBe(true);
        expect(parse({ kind: 'expo', token: 'ExponentPushToken[abc]' })).toBe(
            true,
        );
        expect(parse({ kind: 'expo', token: 'ExpoPushToken[abc]' })).toBe(true);
    });

    it('refuses missing keys, a bad endpoint, a bad token and an unknown kind', () => {
        expect(
            parse({
                kind: 'webpush',
                endpoint: 'https://fcm.googleapis.com/fcm/send/a',
            }),
        ).toBe(false);
        expect(
            parse({
                kind: 'webpush',
                endpoint: 'not a url',
                keys: { p256dh: 'p', auth: 'a' },
            }),
        ).toBe(false);
        expect(parse({ kind: 'expo', token: 'abc' })).toBe(false);
        expect(parse({ kind: 'sms', token: 'abc' })).toBe(false);
    });
});
