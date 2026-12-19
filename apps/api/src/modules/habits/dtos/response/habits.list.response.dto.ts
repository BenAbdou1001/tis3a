import { z } from 'zod';
import { HabitsSchema } from '@modules/habits/dtos/habits.dto';

/**
 * Shapes the active habits, by position (contracts `HabitDto[]`).
 * @public
 */
export const HabitsListResponseSchema = z.array(HabitsSchema);

/**
 * The active habits of the signed-in user.
 * @public
 */
export type HabitsListResponseDto = z.infer<typeof HabitsListResponseSchema>;
