import { z } from 'zod';

/**
 * Validates the query of GET /v1/locations/search.
 * @public
 */
export const LocationsSearchRequestSchema = z.object({
    q: z.string().trim().min(2).max(100),
});

/**
 * Query of GET /v1/locations/search.
 * @public
 */
export type LocationsSearchRequestDto = z.infer<
    typeof LocationsSearchRequestSchema
>;
