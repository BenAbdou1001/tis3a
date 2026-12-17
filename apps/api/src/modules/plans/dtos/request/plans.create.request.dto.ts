import { SCHEDULE_MODES } from '@tis3a/contracts';
import { z } from 'zod';
import { calendarDay } from '@common/prayer/utils/prayer.calculation.util';
import {
    PlansAreaNameMaxLength,
    PlansGoalMaxLength,
    PlansListMaxItems,
    PlansTaskTitleMaxLength,
} from '@modules/plans/constants/plans.constant';

const isUnique = (values: string[]): boolean =>
    new Set(values).size === values.length;
const points = z.int().min(0).max(9);

/**
 * Validates the body of POST /v1/plans/create (contracts `PlanCreateRequest`). The goal length (10) and the 9-point
 * total are product rules, checked by the domain with their own error keys.
 * @public
 */
export const PlansCreateRequestSchema = z
    .object({
        weekStart: z
            .string()
            .refine(
                value => calendarDay(value) !== null,
                'Not a real YYYY-MM-DD date',
            ),
        goalText: z.string().trim().max(PlansGoalMaxLength),
        goalTaskIds: z
            .array(z.uuid())
            .max(PlansListMaxItems)
            .refine(isUnique, 'Duplicate task'),
        newGoalTasks: z
            .array(z.string().trim().min(1).max(PlansTaskTitleMaxLength))
            .max(PlansListMaxItems),
        points: z
            .array(z.object({ areaId: z.uuid(), points }).strict())
            .max(PlansListMaxItems)
            .refine(
                items => isUnique(items.map(item => item.areaId)),
                'Duplicate area',
            ),
        newAreas: z
            .array(
                z
                    .object({
                        name: z
                            .string()
                            .trim()
                            .min(1)
                            .max(PlansAreaNameMaxLength),
                        points,
                    })
                    .strict(),
            )
            .max(PlansListMaxItems),
        scheduleMode: z.enum(SCHEDULE_MODES),
    })
    .strict();

/**
 * Body of POST /v1/plans/create.
 * @public
 */
export type PlansCreateRequestDto = z.infer<typeof PlansCreateRequestSchema>;
