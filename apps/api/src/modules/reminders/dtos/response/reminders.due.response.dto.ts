import { PRAYERS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes the answer of GET /v1/reminders/due (contracts `ReminderDueDto`); `null` when nothing is due.
 * @public
 */
export const RemindersDueResponseSchema = z
    .object({
        prayer: z.enum(PRAYERS),
        at: z.iso.datetime(),
        minutesTo: z.number().int().positive(),
    })
    .nullable();

/**
 * The reminder the in-app banner shows, or `null`.
 * @public
 */
export type RemindersDueResponseDto = z.infer<
    typeof RemindersDueResponseSchema
>;
