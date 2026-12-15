import { z } from 'zod';

/**
 * Validates the body of POST /v1/reminders/subscriptions (contracts `PushSubscribeRequest`).
 * @public
 */
export const RemindersSubscribeRequestSchema = z.discriminatedUnion('kind', [
    z
        .object({
            kind: z.literal('webpush'),
            endpoint: z.url().max(2048),
            keys: z
                .object({
                    p256dh: z.string().min(1).max(256),
                    auth: z.string().min(1).max(256),
                })
                .strict(),
        })
        .strict(),
    z
        .object({
            kind: z.literal('expo'),
            token: z
                .string()
                .max(255)
                .regex(/^(Exponent|Expo)PushToken\[[^\]]+\]$/),
        })
        .strict(),
]);

/**
 * Body of POST /v1/reminders/subscriptions.
 * @public
 */
export type RemindersSubscribeRequestDto = z.infer<
    typeof RemindersSubscribeRequestSchema
>;
