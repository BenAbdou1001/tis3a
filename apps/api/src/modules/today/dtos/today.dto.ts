import { BLOCKS, PRAYERS, TODAY_NOW_KINDS } from '@tis3a/contracts';
import { z } from 'zod';
import { DaypartsDivisionSchema } from '@modules/dayparts/dtos/dayparts.dto';
import { HabitsSchema } from '@modules/habits/dtos/habits.dto';
import { DaysResponseSchema } from '@modules/days/dtos/response/days.response.dto';
import {
    SessionsSchema,
    SessionsTimerSchema,
} from '@modules/sessions/dtos/sessions.dto';
import { TasksSchema } from '@modules/tasks/dtos/tasks.dto';

const AreaMinutesSchema = z.object({
    areaId: z.uuid(),
    minutes: z.number().int(),
});

/**
 * Shapes Today on the wire (contracts `TodayDto`).
 * @public
 */
export const TodaySchema = z.object({
    date: z.iso.date(),
    serverNow: z.iso.datetime(),
    prayers: DaysResponseSchema.shape.prayers,
    blocks: z.array(
        DaysResponseSchema.shape.blocks.element.extend({
            areaId: z.uuid().nullable(),
            division: DaypartsDivisionSchema.nullable(),
        }),
    ),
    now: z.object({
        kind: z.enum(TODAY_NOW_KINDS),
        block: z.enum(BLOCKS).nullable(),
        prayer: z.enum(PRAYERS).nullable(),
        nextPrayer: z.enum(PRAYERS).nullable(),
        minutesToNextPrayer: z.number().int().nullable(),
        habit: HabitsSchema.nullable(),
    }),
    timer: SessionsTimerSchema.nullable(),
    plan: z
        .object({
            goalText: z.string(),
            weekMinutes: z.number().int(),
            targetMinutes: z.number().int(),
            todayMinutes: z.number().int(),
            todayByArea: z.array(AreaMinutesSchema),
        })
        .nullable(),
    sessionsToday: z.array(SessionsSchema),
    recommendation: z
        .discriminatedUnion('mode', [
            z.object({
                mode: z.literal('arrange'),
                areaId: z.uuid(),
                task: TasksSchema.nullable(),
                reason: z.object({
                    areaId: z.uuid(),
                    points: z.number().int(),
                }),
            }),
            z.object({
                mode: z.literal('own'),
                areas: z.array(
                    z.object({
                        areaId: z.uuid(),
                        points: z.number().int(),
                        minutesLeft: z.number().int(),
                    }),
                ),
            }),
        ])
        .nullable(),
    habits: z.array(HabitsSchema),
});

/**
 * Today as it appears on the wire.
 * @public
 */
export type TodayDto = z.infer<typeof TodaySchema>;
