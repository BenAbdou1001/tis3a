import { CALC_METHODS } from '@tis3a/contracts';
import { z } from 'zod';
import { LocationsCoordinatesRequestSchema } from '@modules/locations/dtos/request/locations.coordinates.request.dto';

const isTimezone = (value: string): boolean => {
    try {
        new Intl.DateTimeFormat('en-US', { timeZone: value });
        return true;
    } catch {
        return false;
    }
};

/**
 * Validates the query of GET /v1/locations/preview. The method defaults to ISNA, as in the settings.
 * @public
 */
export const LocationsPreviewRequestSchema =
    LocationsCoordinatesRequestSchema.extend({
        timezone: z
            .string()
            .trim()
            .max(64)
            .refine(isTimezone, 'Not an IANA time zone'),
        method: z.enum(CALC_METHODS).default('isna'),
    });

/**
 * Query of GET /v1/locations/preview.
 * @public
 */
export type LocationsPreviewRequestDto = z.infer<
    typeof LocationsPreviewRequestSchema
>;
