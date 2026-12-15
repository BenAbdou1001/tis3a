import type { ConfigService } from '@nestjs/config';
import { Expo } from 'expo-server-sdk';
import * as webpush from 'web-push';
import { PushMisconfiguredException } from '@common/push/exceptions/push.misconfigured.exception';
import { PushService } from '@common/push/services/push.service';
import type { IPushConfig } from '@configs/push.config';

const sendNotification = vi.hoisted(() => vi.fn());
const sendPushNotificationsAsync = vi.hoisted(() => vi.fn());

vi.mock('web-push', () => ({ sendNotification }));
vi.mock('expo-server-sdk', () => ({
    Expo: class {
        static isExpoPushToken = (token: string): boolean =>
            token.startsWith('ExponentPushToken[');
        sendPushNotificationsAsync = sendPushNotificationsAsync;
    },
}));

const web = {
    kind: 'webpush' as const,
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
    keys: { p256dh: 'p', auth: 'a' },
};
const expo = { kind: 'expo' as const, token: 'ExponentPushToken[abc]' };
const payload = { title: 'Fajr', body: 'In 15 minutes' };

const make = (config: Partial<IPushConfig> = {}): PushService =>
    new PushService({
        getOrThrow: () => ({
            vapid: {
                publicKey: 'pub',
                privateKey: 'priv',
                subject: 'mailto:a@b.c',
            },
            expoAccessToken: null,
            timeoutMs: 1000,
            ...config,
        }),
    } as unknown as ConfigService);

describe('PushService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('exposes the VAPID public key, or refuses without VAPID', () => {
        expect(make().getPublicKey()).toBe('pub');
        expect(() => make({ vapid: null }).getPublicKey()).toThrow(
            PushMisconfiguredException,
        );
    });

    describe('web push', () => {
        it('answers ok and signs with the VAPID keys', async () => {
            sendNotification.mockResolvedValue({});

            expect(await make().send(web, payload)).toBe('ok');
            expect(webpush.sendNotification).toHaveBeenCalledWith(
                { endpoint: web.endpoint, keys: web.keys },
                JSON.stringify(payload),
                expect.objectContaining({
                    vapidDetails: {
                        subject: 'mailto:a@b.c',
                        publicKey: 'pub',
                        privateKey: 'priv',
                    },
                }),
            );
        });

        it.each([404, 410])('answers gone for HTTP %i', async statusCode => {
            sendNotification.mockRejectedValue({ statusCode });

            expect(await make().send(web, payload)).toBe('gone');
        });

        it.each([[500], [429], [undefined]])(
            'answers failed for status %s',
            async statusCode => {
                sendNotification.mockRejectedValue({ statusCode });

                expect(await make().send(web, payload)).toBe('failed');
            },
        );

        it('throws misconfigured without VAPID, before any network call', async () => {
            await expect(
                make({ vapid: null }).send(web, payload),
            ).rejects.toThrow(PushMisconfiguredException);
            expect(sendNotification).not.toHaveBeenCalled();
        });
    });

    describe('expo', () => {
        it('answers ok for an ok ticket', async () => {
            sendPushNotificationsAsync.mockResolvedValue([
                { status: 'ok', id: '1' },
            ]);

            expect(await make().send(expo, payload)).toBe('ok');
            expect(Expo).toBeDefined();
        });

        it('answers gone for DeviceNotRegistered and for a malformed token', async () => {
            sendPushNotificationsAsync.mockResolvedValue([
                {
                    status: 'error',
                    message: 'x',
                    details: { error: 'DeviceNotRegistered' },
                },
            ]);

            expect(await make().send(expo, payload)).toBe('gone');
            expect(
                await make().send({ kind: 'expo', token: 'nope' }, payload),
            ).toBe('gone');
        });

        it('answers failed for another ticket error and for a thrown request', async () => {
            sendPushNotificationsAsync.mockResolvedValueOnce([
                {
                    status: 'error',
                    message: 'x',
                    details: { error: 'MessageRateExceeded' },
                },
            ]);
            expect(await make().send(expo, payload)).toBe('failed');

            sendPushNotificationsAsync.mockRejectedValueOnce(new Error('down'));
            expect(await make().send(expo, payload)).toBe('failed');
        });

        it('works without VAPID', async () => {
            sendPushNotificationsAsync.mockResolvedValue([
                { status: 'ok', id: '1' },
            ]);

            expect(await make({ vapid: null }).send(expo, payload)).toBe('ok');
        });
    });
});
