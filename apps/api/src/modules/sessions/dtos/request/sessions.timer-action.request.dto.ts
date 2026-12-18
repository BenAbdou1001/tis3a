import { z } from 'zod';

/**
 * Validates the body of POST /v1/sessions/timer/action (contracts `TimerActionRequest`): the action, a dot, then
 * 32 random bytes in base64url.
 * @public
 */
export const SessionsTimerActionRequestSchema = z
    .object({ token: z.string().regex(/^(pause|stop)\.[\w-]{43}$/) })
    .strict();

/**
 * Body of POST /v1/sessions/timer/action.
 * @public
 */
export type SessionsTimerActionRequestDto = z.infer<
    typeof SessionsTimerActionRequestSchema
>;
