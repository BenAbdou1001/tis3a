import { PRAYERS, REMINDER_LEAD_MINUTES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes the reminder settings on the wire (contracts `ReminderSettingsDto`).
 * @public
 */
export const RemindersSettingsResponseSchema = z.object({
    enabled: z.boolean(),
    prayers: z.object(
        Object.fromEntries(PRAYERS.map(prayer => [prayer, z.boolean()])),
    ),
    leadMinutes: z.union(REMINDER_LEAD_MINUTES.map(m => z.literal(m))),
    mutedUntil: z.iso.datetime().nullable(),
});

/**
 * The reminder settings of the signed-in user.
 * @public
 */
export type RemindersSettingsResponseDto = z.infer<
    typeof RemindersSettingsResponseSchema
>;
