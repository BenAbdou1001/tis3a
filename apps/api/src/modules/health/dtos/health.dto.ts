import { z } from 'zod';

/**
 * Shapes the health answer on the wire.
 * @public
 */
export const HealthSchema = z.object({
    status: z.literal('ok'),
});

/**
 * Health answer as it appears on the wire.
 * @public
 */
export type HealthDto = z.infer<typeof HealthSchema>;
