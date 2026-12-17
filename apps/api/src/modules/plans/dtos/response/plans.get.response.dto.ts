import { z } from 'zod';
import { PlansSchema } from '@modules/plans/dtos/plans.dto';

/**
 * Shapes the answer of GET /v1/plans/get/:weekStart (contracts `PlanDto | null`).
 * @public
 */
export const PlansGetResponseSchema = PlansSchema.nullable();

/**
 * The plan of a week, or `null`.
 * @public
 */
export type PlansGetResponseDto = z.infer<typeof PlansGetResponseSchema>;
