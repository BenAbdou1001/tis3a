import { BLOCKS, HABIT_MINUTES, SWATCHES } from '@tis3a/contracts';
import { z } from 'zod';
import { HabitsNameMaxLength } from '@modules/habits/constants/habits.constant';

/**
 * Validates the body of POST /v1/habits/create (contracts `HabitCreateRequest`); any length but 30, 60 or 90 is refused.
 * @public
 */
export const HabitsCreateRequestSchema = z
    .object({
        name: z.string().trim().min(1).max(HabitsNameMaxLength),
        swatch: z.enum(SWATCHES).optional(),
        block: z.enum(BLOCKS),
        minutes: z.union(HABIT_MINUTES.map(value => z.literal(value))),
    })
    .strict();

/**
 * Body of POST /v1/habits/create.
 * @public
 */
export type HabitsCreateRequestDto = z.infer<typeof HabitsCreateRequestSchema>;
