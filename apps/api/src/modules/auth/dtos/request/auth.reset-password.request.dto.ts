import { AUTH_CLIENTS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of POST /v1/auth/password/reset.
 * @public
 */
export const AuthResetPasswordRequestSchema = z.object({
    token: z.string().min(1).max(256),
    password: z.string().min(10).max(128),
    client: z.enum(AUTH_CLIENTS),
});

/**
 * Body of POST /v1/auth/password/reset.
 * @public
 */
export type AuthResetPasswordRequestDto = z.infer<
    typeof AuthResetPasswordRequestSchema
>;
