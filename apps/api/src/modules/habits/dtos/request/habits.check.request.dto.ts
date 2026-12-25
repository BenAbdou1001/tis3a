import { z } from 'zod';

/**
 * Validates the query of a habit's check and its undo (contracts `HabitCheckQuery`).
 * @public
 */
export const HabitsCheckRequestSchema = z.object({
    date: z.iso.date().optional(),
});

/**
 * Query of a habit's check and its undo.
 * @public
 */
export type HabitsCheckRequestDto = z.infer<typeof HabitsCheckRequestSchema>;
