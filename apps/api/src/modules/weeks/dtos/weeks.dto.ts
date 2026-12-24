import { z } from 'zod';
import { DaypartsBlockSchema } from '@modules/dayparts/dtos/dayparts.dto';
import { DaysResponseSchema } from '@modules/days/dtos/response/days.response.dto';
import { PlansSchema } from '@modules/plans/dtos/plans.dto';
import { SessionsSchema } from '@modules/sessions/dtos/sessions.dto';
import { TasksSchema } from '@modules/tasks/dtos/tasks.dto';

/**
 * Shapes the Week page data on the wire (contracts `WeekDto`).
 * @public
 */
export const WeeksSchema = z.object({
    weekStart: z.iso.date(),
    isCurrent: z.boolean(),
    isPast: z.boolean(),
    plan: PlansSchema.nullable(),
    targetMinutes: z.number().int(),
    loggedMinutes: z.number().int(),
    sessionsCount: z.number().int(),
    activeDays: z.number().int(),
    elapsedDays: z.number().int(),
    areas: z.array(
        z.object({
            areaId: z.uuid(),
            points: z.number().int(),
            plannedMinutes: z.number().int(),
            loggedMinutes: z.number().int(),
            expanded: z.boolean(),
            tasks: z.array(TasksSchema),
        }),
    ),
    days: z.array(
        z.object({
            date: z.iso.date(),
            prayers: DaysResponseSchema.shape.prayers,
            blocks: z.array(DaypartsBlockSchema),
            sessions: z.array(SessionsSchema),
        }),
    ),
    gridRange: z.object({
        startMinute: z.number().int(),
        endMinute: z.number().int(),
    }),
});

/**
 * The Week page data as it appears on the wire.
 * @public
 */
export type WeeksDto = z.infer<typeof WeeksSchema>;
