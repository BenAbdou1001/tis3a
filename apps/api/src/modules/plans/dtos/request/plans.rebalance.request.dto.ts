import { z } from 'zod';
import { PlansListMaxItems } from '@modules/plans/constants/plans.constant';

/**
 * Validates the body of POST /v1/plans/rebalance/:weekStart (contracts `PlanRebalanceRequest`). The 9-point total and
 * the change from the current points are product rules, checked by the domain with their own error keys.
 * @public
 */
export const PlansRebalanceRequestSchema = z
    .object({
        points: z
            .array(
                z
                    .object({
                        areaId: z.uuid(),
                        points: z.int().min(0).max(9),
                    })
                    .strict(),
            )
            .max(PlansListMaxItems)
            .refine(
                items =>
                    new Set(items.map(item => item.areaId)).size ===
                    items.length,
                'Duplicate area',
            ),
    })
    .strict();

/**
 * Body of POST /v1/plans/rebalance/:weekStart.
 * @public
 */
export type PlansRebalanceRequestDto = z.infer<
    typeof PlansRebalanceRequestSchema
>;
