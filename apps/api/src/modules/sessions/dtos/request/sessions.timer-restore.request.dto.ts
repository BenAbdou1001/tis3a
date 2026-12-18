import { z } from 'zod';

/**
 * Validates the body of POST /v1/sessions/timer/restore (contracts `TimerRestoreRequest`).
 * @public
 */
export const SessionsTimerRestoreRequestSchema = z
    .object({ restoreToken: z.uuid() })
    .strict();

/**
 * Body of POST /v1/sessions/timer/restore.
 * @public
 */
export type SessionsTimerRestoreRequestDto = z.infer<
    typeof SessionsTimerRestoreRequestSchema
>;
