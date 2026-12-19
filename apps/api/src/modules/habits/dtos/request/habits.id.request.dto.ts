import { z } from 'zod';

/**
 * Validates the route params that address one habit.
 * @public
 */
export const HabitsIdRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one habit.
 * @public
 */
export type HabitsIdRequestDto = z.infer<typeof HabitsIdRequestSchema>;
