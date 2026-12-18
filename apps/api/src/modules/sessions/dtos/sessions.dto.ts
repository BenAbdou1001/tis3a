import {
    BLOCKS,
    SESSION_SOURCES,
    TIMER_TARGET_MINUTES,
} from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes a session on the wire (contracts `SessionDto`).
 * @public
 */
export const SessionsSchema = z.object({
    id: z.uuid(),
    areaId: z.uuid(),
    areaName: z.string().nullable(),
    subCategoryId: z.uuid().nullable(),
    subCategoryName: z.string().nullable(),
    taskId: z.uuid().nullable(),
    taskTitle: z.string().nullable(),
    date: z.iso.date(),
    startMinute: z.number().int(),
    minutes: z.number().int(),
    startedAt: z.iso.datetime(),
    block: z.enum(BLOCKS),
    source: z.enum(SESSION_SOURCES),
});

/**
 * Session as it appears on the wire.
 * @public
 */
export type SessionsDto = z.infer<typeof SessionsSchema>;

/**
 * Shapes the running timer on the wire (contracts `TimerDto`).
 * @public
 */
export const SessionsTimerSchema = z.object({
    areaId: z.uuid(),
    subCategoryId: z.uuid().nullable(),
    taskId: z.uuid().nullable(),
    block: z.enum(BLOCKS),
    startedAt: z.iso.datetime(),
    targetMinutes: z.literal(TIMER_TARGET_MINUTES).nullable(),
    pausedAt: z.iso.datetime().nullable(),
    pausedSeconds: z.number().int(),
    oneOff: z.boolean(),
    serverNow: z.iso.datetime(),
});

/**
 * Timer as it appears on the wire.
 * @public
 */
export type SessionsTimerDto = z.infer<typeof SessionsTimerSchema>;

/**
 * Shapes the answer to a timer stop (contracts `TimerStopResponse`).
 * @public
 */
export const SessionsTimerStopSchema = z.discriminatedUnion('discarded', [
    z.object({ discarded: z.literal(true), restoreToken: z.uuid() }),
    z.object({
        discarded: z.literal(false),
        session: SessionsSchema,
        askFinishTask: z.boolean(),
    }),
]);

/**
 * Timer stop answer as it appears on the wire.
 * @public
 */
export type SessionsTimerStopDto = z.infer<typeof SessionsTimerStopSchema>;
