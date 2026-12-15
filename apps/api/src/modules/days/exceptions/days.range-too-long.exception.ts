import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { DaysRangeMaxDays } from '@modules/days/constants/days.constant';
import { EnumDaysStatusCodeError } from '@modules/days/enums/days.status-code.enum';

/**
 * Raised when a range holds more days than allowed.
 * @public
 */
export class DaysRangeTooLongException extends AppBaseException {
    readonly module = 'days';
    readonly statusCode = EnumDaysStatusCodeError.rangeTooLong;
    readonly statusCodeKey = EnumDaysStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super(`A range holds at most ${DaysRangeMaxDays} days`);
    }
}
