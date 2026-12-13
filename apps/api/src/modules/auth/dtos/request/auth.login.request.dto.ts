import { AUTH_CLIENTS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of POST /v1/auth/login.
 * @public
 */
export const AuthLoginRequestSchema = z.object({
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
    password: z.string().min(1).max(128),
    client: z.enum(AUTH_CLIENTS),
});

/**
 * Body of POST /v1/auth/login.
 * @public
 */
export type AuthLoginRequestDto = z.infer<typeof AuthLoginRequestSchema>;
