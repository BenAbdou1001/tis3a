import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPlansStatusCodeError } from '@modules/plans/enums/plans.status-code.enum';

/**
 * Raised when the week already has a plan.
 * @public
 */
export class PlansAlreadyExistsException extends AppBaseException {
    readonly module = 'plans';
    readonly statusCode = EnumPlansStatusCodeError.alreadyExists;
    readonly statusCodeKey = EnumPlansStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The week already has a plan');
    }
}
