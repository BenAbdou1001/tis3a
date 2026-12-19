import { CLOSE_MODES } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes a close on the wire (contracts `CloseDto`).
 * @public
 */
export const ClosesSchema = z.object({
    id: z.uuid(),
    date: z.iso.date(),
    mode: z.enum(CLOSE_MODES),
    note: z.string().nullable(),
    closedAt: z.iso.datetime(),
    locksAt: z.iso.datetime(),
});

/**
 * A close as it appears on the wire.
 * @public
 */
export type ClosesDto = z.infer<typeof ClosesSchema>;
