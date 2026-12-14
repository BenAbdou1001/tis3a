import { z } from 'zod';

/**
 * Validates the body of POST /v1/auth/email/verify.
 * @public
 */
export const AuthVerifyEmailRequestSchema = z.object({
    token: z.string().min(1).max(256),
});

/**
 * Body of POST /v1/auth/email/verify.
 * @public
 */
export type AuthVerifyEmailRequestDto = z.infer<
    typeof AuthVerifyEmailRequestSchema
>;
