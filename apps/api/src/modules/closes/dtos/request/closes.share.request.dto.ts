import { SHARE_FORMATS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the body of POST /v1/closes/share/:id (contracts `ShareRequest`).
 * @public
 */
export const ClosesShareRequestSchema = z
    .object({ format: z.enum(SHARE_FORMATS) })
    .strict();

/**
 * Body of POST /v1/closes/share/:id.
 * @public
 */
export type ClosesShareRequestDto = z.infer<typeof ClosesShareRequestSchema>;
