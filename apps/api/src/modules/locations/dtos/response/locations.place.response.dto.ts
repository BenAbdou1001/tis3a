import { z } from 'zod';

/**
 * Shapes a city candidate on the wire (contracts `LocationPlaceDto`).
 * @public
 */
export const LocationsPlaceResponseSchema = z.object({
    displayName: z.string(),
    city: z.string(),
    country: z.string(),
    countryCode: z.string(),
    lat: z.number(),
    lng: z.number(),
    timezone: z.string(),
});

/**
 * A city candidate as it appears on the wire.
 * @public
 */
export type LocationsPlaceResponseDto = z.infer<
    typeof LocationsPlaceResponseSchema
>;
