import { z } from 'zod';
import { HabitsCreateRequestSchema } from '@modules/habits/dtos/request/habits.create.request.dto';

/**
 * Validates the body of PUT /v1/habits/update/:id (contracts `HabitUpdateRequest`): the create keys, each optional.
 * @public
 */
export const HabitsUpdateRequestSchema = HabitsCreateRequestSchema.partial();

/**
 * Body of PUT /v1/habits/update/:id.
 * @public
 */
export type HabitsUpdateRequestDto = z.infer<typeof HabitsUpdateRequestSchema>;
