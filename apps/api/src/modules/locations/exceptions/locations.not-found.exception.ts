import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumLocationsStatusCodeError } from '@modules/locations/enums/locations.status-code.enum';

/**
 * Raised when reverse geocoding finds no city at the coordinates.
 * @public
 */
export class LocationsNotFoundException extends AppBaseException {
    readonly module = 'locations';
    readonly statusCode = EnumLocationsStatusCodeError.notFound;
    readonly statusCodeKey = EnumLocationsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('No city found at these coordinates');
    }
}
