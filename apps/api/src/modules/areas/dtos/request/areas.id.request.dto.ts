import { z } from 'zod';

/**
 * Validates the route params that address one area.
 * @public
 */
export const AreasIdRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one area.
 * @public
 */
export type AreasIdRequestDto = z.infer<typeof AreasIdRequestSchema>;
