import { z } from 'zod';
import { AreasSchema } from '@modules/areas/dtos/areas.dto';

/**
 * Shapes the active areas, by position (contracts `AreaDto[]`).
 * @public
 */
export const AreasListResponseSchema = z.array(AreasSchema);

/**
 * The active areas of the signed-in user.
 * @public
 */
export type AreasListResponseDto = z.infer<typeof AreasListResponseSchema>;
