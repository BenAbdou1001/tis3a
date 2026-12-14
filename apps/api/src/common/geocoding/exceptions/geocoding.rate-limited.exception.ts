import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumGeocodingStatusCodeError } from '@common/geocoding/enums/geocoding.status-code.enum';

/**
 * Raised when the 1 request/s queue to Nominatim is already too long to wait in.
 * @public
 */
export class GeocodingRateLimitedException extends AppBaseException {
    readonly module = 'geocoding';
    readonly statusCode = EnumGeocodingStatusCodeError.rateLimited;
    readonly statusCodeKey = EnumGeocodingStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.SERVICE_UNAVAILABLE;

    constructor() {
        super('The location service is busy, try again shortly');
    }
}
