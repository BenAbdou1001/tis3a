import { BLOCKS, SESSION_SOURCES } from '@tis3a/contracts';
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
