import { z } from 'zod';

/**
 * Validates the body of POST /v1/auth/password/forgot.
 * @public
 */
export const AuthForgotPasswordRequestSchema = z.object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});

/**
 * Body of POST /v1/auth/password/forgot.
 * @public
 */
export type AuthForgotPasswordRequestDto = z.infer<
    typeof AuthForgotPasswordRequestSchema
>;
