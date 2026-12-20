import { z } from 'zod';

/**
 * Validates the route params that address one close.
 * @public
 */
export const ClosesIdRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one close.
 * @public
 */
export type ClosesIdRequestDto = z.infer<typeof ClosesIdRequestSchema>;
