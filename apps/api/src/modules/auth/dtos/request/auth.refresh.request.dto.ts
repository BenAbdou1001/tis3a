import { AUTH_CLIENTS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of POST /v1/auth/refresh.
 * @public
 */
export const AuthRefreshRequestSchema = z.object({
    client: z.enum(AUTH_CLIENTS),
    refreshToken: z.string().min(1).max(256).optional(),
});

/**
 * Body of POST /v1/auth/refresh.
 * @public
 */
export type AuthRefreshRequestDto = z.infer<typeof AuthRefreshRequestSchema>;
