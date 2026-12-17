import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPlansStatusCodeError } from '@modules/plans/enums/plans.status-code.enum';

/**
 * Raised when the plan, or an area sent with it, is not an active one of the user, or onboarding completes without a plan.
 * @public
 */
export class PlansNotFoundException extends AppBaseException {
    readonly module = 'plans';
    readonly statusCode = EnumPlansStatusCodeError.notFound;
    readonly statusCodeKey = EnumPlansStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Plan or area not found');
    }
}
