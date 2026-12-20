import type { AccountDeleteRequest } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of an account deletion; the phrase itself is checked by the domain.
 * @public
 */
export const AccountDeleteRequestSchema = z.object({
    confirmation: z.string().trim().max(50),
}) satisfies z.ZodType<AccountDeleteRequest>;

/**
 * Body of an account deletion.
 * @public
 */
export type AccountDeleteRequestDto = z.infer<
    typeof AccountDeleteRequestSchema
>;
