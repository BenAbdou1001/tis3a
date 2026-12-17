import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPlansStatusCodeError } from '@modules/plans/enums/plans.status-code.enum';

/**
 * Raised when the week start is not the start of the user's current or next week.
 * @public
 */
export class PlansWeekInvalidException extends AppBaseException {
    readonly module = 'plans';
    readonly statusCode = EnumPlansStatusCodeError.weekInvalid;
    readonly statusCodeKey = EnumPlansStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('Not the start of this or next week');
    }
}
