import { z } from 'zod';

/**
 * Validates the route params that address one session.
 * @public
 */
export const SessionsIdRequestSchema = z.object({
    id: z.uuid(),
});

/**
 * Route params that address one session.
 * @public
 */
export type SessionsIdRequestDto = z.infer<typeof SessionsIdRequestSchema>;
