import { z } from 'zod';

/** A query-string decimal. `z.coerce.number()` would turn an empty value into 0. */
const decimal = (limit: number) =>
    z
        .string()
        .regex(/^-?\d+(\.\d+)?$/)
        .transform(Number)
        .pipe(z.number().min(-limit).max(limit));

/**
 * Validates the query of GET /v1/locations/reverse.
 * @public
 */
export const LocationsCoordinatesRequestSchema = z.object({
    lat: decimal(90),
    lng: decimal(180),
});

/**
 * Query of GET /v1/locations/reverse.
 * @public
 */
export type LocationsCoordinatesRequestDto = z.infer<
    typeof LocationsCoordinatesRequestSchema
>;
