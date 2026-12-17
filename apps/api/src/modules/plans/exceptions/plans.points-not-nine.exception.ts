import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPlansStatusCodeError } from '@modules/plans/enums/plans.status-code.enum';

/**
 * Raised when a plan does not total exactly 9 points.
 * @public
 */
export class PlansPointsNotNineException extends AppBaseException {
    readonly module = 'plans';
    readonly statusCode = EnumPlansStatusCodeError.pointsNotNine;
    readonly statusCodeKey = EnumPlansStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('Points must total exactly 9');
    }
}
