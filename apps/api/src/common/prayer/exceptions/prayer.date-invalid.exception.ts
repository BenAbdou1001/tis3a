import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPrayerStatusCodeError } from '@common/prayer/enums/prayer.status-code.enum';

/**
 * Raised when a week helper gets text that is not a real `YYYY-MM-DD` date.
 * @public
 */
export class PrayerDateInvalidException extends AppBaseException {
    readonly module = 'prayer';
    readonly statusCode = EnumPrayerStatusCodeError.dateInvalid;
    readonly statusCodeKey = EnumPrayerStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The date is not a valid calendar date (YYYY-MM-DD)');
    }
}
