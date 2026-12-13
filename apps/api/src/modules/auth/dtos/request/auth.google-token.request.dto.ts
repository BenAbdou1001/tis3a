import { z } from 'zod';

/**
 * Validates the body of POST /v1/auth/google/token.
 * @public
 */
export const AuthGoogleTokenRequestSchema = z.object({
    idToken: z.string().min(1).max(4096),
});

/**
 * Body of POST /v1/auth/google/token.
 * @public
 */
export type AuthGoogleTokenRequestDto = z.infer<
    typeof AuthGoogleTokenRequestSchema
>;
