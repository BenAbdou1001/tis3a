import { z } from 'zod';

const lenient = z.string().optional().catch(undefined);

/**
 * Validates the query of GET /v1/auth/google/callback. It never fails: a bad
 * value reads as missing, so the browser is redirected instead of shown JSON.
 * @public
 */
export const AuthGoogleCallbackRequestSchema = z.object({
    code: lenient,
    state: lenient,
    error: lenient,
});

/**
 * Query of GET /v1/auth/google/callback.
 * @public
 */
export type AuthGoogleCallbackRequestDto = z.infer<
    typeof AuthGoogleCallbackRequestSchema
>;
