import { AUTH_CLIENTS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of POST /v1/auth/register.
 * @public
 */
export const AuthRegisterRequestSchema = z.object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    password: z.string().min(10).max(128),
    displayName: z.string().trim().min(1).max(80),
    client: z.enum(AUTH_CLIENTS),
});

/**
 * Body of POST /v1/auth/register.
 * @public
 */
export type AuthRegisterRequestDto = z.infer<typeof AuthRegisterRequestSchema>;
