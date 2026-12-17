import { PLAN_STATUSES, SCHEDULE_MODES } from '@tis3a/contracts';
import { z } from 'zod';
import { TasksSchema } from '@modules/tasks/dtos/tasks.dto';

/**
 * Shapes a week plan on the wire (contracts `PlanDto`).
 * @public
 */
export const PlansSchema = z.object({
    weekStart: z.iso.date(),
    goalText: z.string(),
    goalTasks: z.array(TasksSchema),
    points: z.array(
        z.object({
            areaId: z.uuid(),
            points: z.number().int(),
            plannedMinutes: z.number().int(),
        }),
    ),
    scheduleMode: z.enum(SCHEDULE_MODES),
    status: z.enum(PLAN_STATUSES),
    rebalances: z.array(
        z.object({
            effectiveDate: z.iso.date(),
            appliedAt: z.iso.datetime(),
            before: z.record(z.uuid(), z.number().int()),
            after: z.record(z.uuid(), z.number().int()),
        }),
    ),
});

/**
 * Week plan as it appears on the wire.
 * @public
 */
export type PlansDto = z.infer<typeof PlansSchema>;
