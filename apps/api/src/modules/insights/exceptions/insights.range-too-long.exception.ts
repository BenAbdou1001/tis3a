import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { InsightsRangeMaxDays } from '@modules/insights/constants/insights.constant';
import { EnumInsightsStatusCodeError } from '@modules/insights/enums/insights.status-code.enum';

/**
 * Raised when an insights range holds more days than allowed.
 * @public
 */
export class InsightsRangeTooLongException extends AppBaseException {
    readonly module = 'insights';
    readonly statusCode = EnumInsightsStatusCodeError.rangeTooLong;
    readonly statusCodeKey = EnumInsightsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super(`An insights range holds at most ${InsightsRangeMaxDays} days`);
    }
}
