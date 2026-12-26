import { AUTH_CLIENTS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of PUT /v1/me/password.
 * @public
 */
export const AuthChangePasswordRequestSchema = z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z.string().min(10).max(128),
    client: z.enum(AUTH_CLIENTS),
});

/**
 * Body of PUT /v1/me/password.
 * @public
 */
export type AuthChangePasswordRequestDto = z.infer<
    typeof AuthChangePasswordRequestSchema
>;
