import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPlansStatusCodeError } from '@modules/plans/enums/plans.status-code.enum';

/**
 * Raised when a rebalance submits the points already in force.
 * @public
 */
export class PlansRebalanceUnchangedException extends AppBaseException {
    readonly module = 'plans';
    readonly statusCode = EnumPlansStatusCodeError.rebalanceUnchanged;
    readonly statusCodeKey = EnumPlansStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The points are unchanged');
    }
}
