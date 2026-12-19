import { VERDICTS } from '@tis3a/contracts';
import { z } from 'zod';
import { PlansCreateRequestSchema } from '@modules/plans/dtos/request/plans.create.request.dto';
import { ReviewsCarryMaxItems } from '@modules/reviews/constants/reviews.constant';

/**
 * Validates the body of POST /v1/reviews/complete/:weekStart (contracts `ReviewCompleteRequest`). Which tasks can be
 * carried and which week `nextPlan` is for are checked by the domain with their own error keys.
 * @public
 */
export const ReviewsCompleteRequestSchema = z
    .object({
        verdict: z.enum(VERDICTS),
        carryTaskIds: z
            .array(z.uuid())
            .max(ReviewsCarryMaxItems)
            .refine(ids => new Set(ids).size === ids.length, 'Duplicate task'),
        nextPlan: PlansCreateRequestSchema,
    })
    .strict();

/**
 * Body of POST /v1/reviews/complete/:weekStart.
 * @public
 */
export type ReviewsCompleteRequestDto = z.infer<
    typeof ReviewsCompleteRequestSchema
>;
