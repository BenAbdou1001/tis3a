import { TIMER_TARGET_MINUTES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of POST /v1/sessions/timer/start (contracts `TimerStartRequest`).
 * @public
 */
export const SessionsTimerStartRequestSchema = z
    .object({
        areaId: z.uuid(),
        subCategoryId: z.uuid().optional(),
        taskId: z.uuid().optional(),
        targetMinutes: z.literal(TIMER_TARGET_MINUTES).optional(),
        oneOff: z.boolean().optional(),
    })
    .strict();

/**
 * Body of POST /v1/sessions/timer/start.
 * @public
 */
export type SessionsTimerStartRequestDto = z.infer<
    typeof SessionsTimerStartRequestSchema
>;
