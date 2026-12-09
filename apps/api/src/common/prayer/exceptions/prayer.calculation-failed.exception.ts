import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPrayerStatusCodeError } from '@common/prayer/enums/prayer.status-code.enum';

/**
 * Raised when no usable set of five prayer times exists for the input.
 * @public
 */
export class PrayerCalculationFailedException extends AppBaseException {
    readonly module = 'prayer';
    readonly statusCode = EnumPrayerStatusCodeError.calculationFailed;
    readonly statusCodeKey = EnumPrayerStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('Prayer times cannot be computed for this location and date');
    }
}
