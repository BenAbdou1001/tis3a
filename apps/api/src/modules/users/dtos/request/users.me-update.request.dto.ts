import { THEMES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of PATCH /v1/me. Unknown keys are refused so a typo never passes silently.
 * @public
 */
export const UsersMeUpdateRequestSchema = z
    .object({
        displayName: z.string().trim().min(1).max(80).optional(),
        // Arabic only at launch (D-06) and the next languages are undecided, so any language tag is accepted.
        locale: z
            .string()
            .trim()
            .max(16)
            .regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/)
            .optional(),
        theme: z.enum(THEMES).optional(),
    })
    .strict();

/**
 * Body of PATCH /v1/me.
 * @public
 */
export type UsersMeUpdateRequestDto = z.infer<
    typeof UsersMeUpdateRequestSchema
>;
