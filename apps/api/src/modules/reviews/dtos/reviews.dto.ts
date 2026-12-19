import { VERDICTS } from '@tis3a/contracts';
import { z } from 'zod';
import { PlansSchema } from '@modules/plans/dtos/plans.dto';

/**
 * Shapes a completed wrap-up on the wire (contracts `ReviewDto`).
 * @public
 */
export const ReviewsSchema = z.object({
    weekStart: z.iso.date(),
    verdict: z.enum(VERDICTS),
    carriedTaskIds: z.array(z.uuid()),
    droppedTaskIds: z.array(z.uuid()),
    completedAt: z.iso.datetime(),
    mismatchHint: z.boolean(),
    nextPlan: PlansSchema,
});

/**
 * A completed wrap-up as it appears on the wire.
 * @public
 */
export type ReviewsDto = z.infer<typeof ReviewsSchema>;
