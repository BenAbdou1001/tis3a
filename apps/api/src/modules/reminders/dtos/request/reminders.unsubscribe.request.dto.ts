import { z } from 'zod';

/**
 * Validates the body of DELETE /v1/reminders/subscriptions: the web push endpoint or the Expo token.
 * @public
 */
export const RemindersUnsubscribeRequestSchema = z
    .object({ endpoint: z.string().min(1).max(2048) })
    .strict();

/**
 * Body of DELETE /v1/reminders/subscriptions.
 * @public
 */
export type RemindersUnsubscribeRequestDto = z.infer<
    typeof RemindersUnsubscribeRequestSchema
>;
