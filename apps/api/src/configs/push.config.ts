import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IPushConfig {
    /** `null` when VAPID is not configured: Web Push is then unavailable. */
    vapid: {
        publicKey: string;
        privateKey: string;
        /** `mailto:` or `https:` contact the push services may use. */
        subject: string;
    } | null;
    /** Optional: only needed when the Expo project enforces access tokens. */
    expoAccessToken: string | null;
    timeoutMs: number;
}

export default registerAs('push', (): IPushConfig => {
    const env = AppEnvSchema.parse(process.env);
    const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = env;

    return {
        vapid:
            VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY && VAPID_SUBJECT
                ? {
                      publicKey: VAPID_PUBLIC_KEY,
                      privateKey: VAPID_PRIVATE_KEY,
                      subject: VAPID_SUBJECT,
                  }
                : null,
        expoAccessToken: env.EXPO_ACCESS_TOKEN ?? null,
        timeoutMs: 10_000,
    };
});
