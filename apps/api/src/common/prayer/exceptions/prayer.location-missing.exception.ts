import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPrayerStatusCodeError } from '@common/prayer/enums/prayer.status-code.enum';

/**
 * Raised when prayer times are asked for without coordinates.
 * @public
 */
export class PrayerLocationMissingException extends AppBaseException {
    readonly module = 'prayer';
    readonly statusCode = EnumPrayerStatusCodeError.locationMissing;
    readonly statusCodeKey = EnumPrayerStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('A location is needed to compute prayer times');
    }
}
