import { z } from 'zod';

/**
 * Validates the body of PUT /v1/sessions/timer/task (contracts `TimerTaskRequest`).
 * @public
 */
export const SessionsTimerTaskRequestSchema = z
    .object({ taskId: z.uuid().nullable() })
    .strict();

/**
 * Body of PUT /v1/sessions/timer/task.
 * @public
 */
export type SessionsTimerTaskRequestDto = z.infer<
    typeof SessionsTimerTaskRequestSchema
>;
