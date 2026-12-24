import { BLOCKS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the route params that address one block of today.
 * @public
 */
export const DaypartsBlockRequestSchema = z.object({ block: z.enum(BLOCKS) });

/**
 * Route params that address one block of today.
 * @public
 */
export type DaypartsBlockRequestDto = z.infer<
    typeof DaypartsBlockRequestSchema
>;
