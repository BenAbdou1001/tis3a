import { z } from 'zod';
import { calendarDay } from '@common/prayer/utils/prayer.calculation.util';

const DayMinutes = 1440;

/**
 * Validates the body of POST /v1/sessions/create (contracts `SessionCreateRequest`): the session ends by midnight.
 * @public
 */
export const SessionsCreateRequestSchema = z
    .object({
        areaId: z.uuid(),
        subCategoryId: z.uuid().optional(),
        taskId: z.uuid().optional(),
        date: z
            .string()
            .refine(
                value => calendarDay(value) !== null,
                'Not a real YYYY-MM-DD date',
            ),
        startMinute: z
            .number()
            .int()
            .min(0)
            .max(DayMinutes - 1),
        minutes: z.number().int().min(1).max(DayMinutes),
    })
    .strict()
    .refine(body => body.startMinute + body.minutes <= DayMinutes, {
        path: ['minutes'],
        message: 'The session must end by midnight',
    });

/**
 * Body of POST /v1/sessions/create.
 * @public
 */
export type SessionsCreateRequestDto = z.infer<
    typeof SessionsCreateRequestSchema
>;
