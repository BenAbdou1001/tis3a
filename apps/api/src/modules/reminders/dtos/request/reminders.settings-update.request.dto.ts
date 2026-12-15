import { PRAYERS, REMINDER_LEAD_MINUTES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of PUT /v1/reminders/settings (contracts `ReminderSettingsUpdateRequest`). Every key is
 * optional; unknown keys are refused. The lead time is one of 0, 5, 10, 15 or 30.
 * @public
 */
export const RemindersSettingsUpdateRequestSchema = z
    .object({
        enabled: z.boolean().optional(),
        prayers: z
            .object(
                Object.fromEntries(
                    PRAYERS.map(prayer => [prayer, z.boolean().optional()]),
                ),
            )
            .strict()
            .optional(),
        leadMinutes: z
            .number()
            .refine(value =>
                (REMINDER_LEAD_MINUTES as readonly number[]).includes(value),
            )
            .optional(),
    })
    .strict();

/**
 * Body of PUT /v1/reminders/settings.
 * @public
 */
export type RemindersSettingsUpdateRequestDto = z.infer<
    typeof RemindersSettingsUpdateRequestSchema
>;
