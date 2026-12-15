import { z } from 'zod';

/**
 * Shapes the answer of GET /v1/reminders/vapid-key (contracts `VapidKeyDto`).
 * @public
 */
export const RemindersVapidKeyResponseSchema = z.object({
    publicKey: z.string(),
});

/**
 * The VAPID public key web clients subscribe with.
 * @public
 */
export type RemindersVapidKeyResponseDto = z.infer<
    typeof RemindersVapidKeyResponseSchema
>;
