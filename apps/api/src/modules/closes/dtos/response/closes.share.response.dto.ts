import { z } from 'zod';

/**
 * Shapes the answer of POST /v1/closes/share/:id (contracts `ShareDto`).
 * @public
 */
export const ClosesShareResponseSchema = z.discriminatedUnion('status', [
    z.object({
        status: z.literal('ready'),
        url: z.url(),
        expiresAt: z.iso.datetime(),
    }),
    z.object({ status: z.literal('pending') }),
]);

/**
 * The answer of POST /v1/closes/share/:id as it appears on the wire.
 * @public
 */
export type ClosesShareResponseDto = z.infer<typeof ClosesShareResponseSchema>;
