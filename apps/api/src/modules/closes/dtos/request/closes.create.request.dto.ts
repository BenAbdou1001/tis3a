import { CLOSE_MODES, CLOSE_NOTE_MAX } from '@tis3a/contracts';
import { z } from 'zod';
import { ClosesDateRequestSchema } from '@modules/closes/dtos/request/closes.date.request.dto';

/**
 * Validates the body of POST /v1/closes/create (contracts `CloseCreateRequest`). When the day can be closed is checked
 * by the domain with its own error keys.
 * @public
 */
export const ClosesCreateRequestSchema = ClosesDateRequestSchema.extend({
    note: z.string().trim().max(CLOSE_NOTE_MAX).optional(),
    mode: z.enum(CLOSE_MODES),
}).strict();

/**
 * Body of POST /v1/closes/create.
 * @public
 */
export type ClosesCreateRequestDto = z.infer<typeof ClosesCreateRequestSchema>;
