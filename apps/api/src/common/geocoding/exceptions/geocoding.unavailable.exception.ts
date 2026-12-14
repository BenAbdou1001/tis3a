import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumGeocodingStatusCodeError } from '@common/geocoding/enums/geocoding.status-code.enum';

/**
 * Raised when Nominatim cannot answer (timeout, 5xx, refusal) and no cached answer exists.
 * @public
 */
export class GeocodingUnavailableException extends AppBaseException {
    readonly module = 'geocoding';
    readonly statusCode = EnumGeocodingStatusCodeError.unavailable;
    readonly statusCodeKey = EnumGeocodingStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.SERVICE_UNAVAILABLE;

    constructor() {
        super('The location service is unavailable');
    }
}
