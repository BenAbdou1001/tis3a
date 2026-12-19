import {
    BLOCKS,
    HABIT_MINUTES,
    HABIT_STATUSES,
    HABIT_WEEK_STATES,
    SWATCHES,
} from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes a habit with today's window, status, streak, week and slipping flag on the wire (contracts `HabitDto`).
 * @public
 */
export const HabitsSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    swatch: z.enum(SWATCHES),
    block: z.enum(BLOCKS),
    minutes: z.union(HABIT_MINUTES.map(value => z.literal(value))),
    position: z.int(),
    window: z.object({
        block: z.enum(BLOCKS),
        start: z.string(),
        end: z.string(),
        moved: z.boolean(),
    }),
    status: z.enum(HABIT_STATUSES),
    streak: z.object({
        current: z.int(),
        best: z.int(),
        restDayUsedThisWeek: z.boolean(),
        consistency: z.number(),
    }),
    week: z.array(
        z.object({ date: z.iso.date(), state: z.enum(HABIT_WEEK_STATES) }),
    ),
    slipping: z.boolean(),
});

/**
 * Habit as it appears on the wire.
 * @public
 */
export type HabitsDto = z.infer<typeof HabitsSchema>;
