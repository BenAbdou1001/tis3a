import { z } from 'zod';

/**
 * Shapes GET /v1/habits/history/:id: 365 days ending today (contracts `HabitHistoryDayDto[]`).
 * @public
 */
export const HabitsHistoryResponseSchema = z.array(
    z.object({
        date: z.iso.date(),
        done: z.boolean(),
        late: z.boolean(),
        streakAtDate: z.int(),
        forgiven: z.boolean(),
    }),
);

/**
 * A habit's last 365 days.
 * @public
 */
export type HabitsHistoryResponseDto = z.infer<
    typeof HabitsHistoryResponseSchema
>;
