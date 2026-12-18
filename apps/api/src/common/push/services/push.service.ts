import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Expo } from 'expo-server-sdk';
import * as webpush from 'web-push';
import { PushMisconfiguredException } from '@common/push/exceptions/push.misconfigured.exception';
import type {
    IPushPayload,
    IPushResult,
    IPushTarget,
} from '@common/push/interfaces/push.interface';
import type { IPushConfig } from '@configs/push.config';

/** How long a push service keeps a notification for a device that is offline. */
const TtlSeconds = 3600;
/** The push service answers 404 or 410 once a subscription is expired or revoked. */
const GoneStatuses = [404, 410];

/** The only place that calls the Web Push services and Expo. Never logs keys, tokens or endpoints. */
@Injectable()
export class PushService {
    private readonly logger = new Logger(PushService.name);
    private expo: Expo | null = null;

    constructor(private readonly configService: ConfigService) {}

    private get config(): IPushConfig {
        return this.configService.getOrThrow<IPushConfig>('push');
    }

    private expoClient(): Expo {
        this.expo ??= new Expo({
            accessToken: this.config.expoAccessToken ?? undefined,
        });

        return this.expo;
    }

    private async sendWebPush(
        target: Extract<IPushTarget, { kind: 'webpush' }>,
        payload: IPushPayload,
    ): Promise<IPushResult> {
        const { vapid, timeoutMs } = this.config;
        if (!vapid) {
            throw new PushMisconfiguredException();
        }
        try {
            await webpush.sendNotification(
                { endpoint: target.endpoint, keys: target.keys },
                JSON.stringify(payload),
                {
                    vapidDetails: {
                        subject: vapid.subject,
                        publicKey: vapid.publicKey,
                        privateKey: vapid.privateKey,
                    },
                    TTL: TtlSeconds,
                    timeout: timeoutMs,
                },
            );

            return 'ok';
        } catch (error) {
            const status = (error as { statusCode?: number }).statusCode;
            if (status !== undefined && GoneStatuses.includes(status)) {
                return 'gone';
            }
            this.logger.warn(`Web Push failed (status ${status ?? 'none'})`);

            return 'failed';
        }
    }

    private async sendExpo(
        target: Extract<IPushTarget, { kind: 'expo' }>,
        payload: IPushPayload,
    ): Promise<IPushResult> {
        if (!Expo.isExpoPushToken(target.token)) {
            return 'gone';
        }
        try {
            const [ticket] = await this.expoClient().sendPushNotificationsAsync(
                [
                    {
                        to: target.token,
                        title: payload.title,
                        body: payload.body,
                        sound: 'default',
                        // everything but title and body; JSON drops the keys left undefined
                        data: {
                            url: payload.url,
                            actions: payload.actions,
                            actionTokens: payload.actionTokens,
                        },
                    },
                ],
            );
            if (ticket?.status === 'ok') {
                return 'ok';
            }
            if (ticket?.details?.error === 'DeviceNotRegistered') {
                return 'gone';
            }
            this.logger.warn(
                `Expo push refused (${ticket?.details?.error ?? 'no ticket'})`,
            );

            return 'failed';
        } catch {
            this.logger.warn('Expo push request failed');

            return 'failed';
        }
    }

    /** The VAPID public key a browser subscribes with. */
    getPublicKey(): string {
        const { vapid } = this.config;
        if (!vapid) {
            throw new PushMisconfiguredException();
        }

        return vapid.publicKey;
    }

    /** Sends one notification. Throws only when the channel has no credentials; a delivery problem is a result. */
    async send(
        target: IPushTarget,
        payload: IPushPayload,
    ): Promise<IPushResult> {
        return target.kind === 'webpush'
            ? this.sendWebPush(target, payload)
            : this.sendExpo(target, payload);
    }
}
