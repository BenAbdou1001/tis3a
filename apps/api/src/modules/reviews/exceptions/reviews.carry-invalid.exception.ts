import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumReviewsStatusCodeError } from '@modules/reviews/enums/reviews.status-code.enum';

/**
 * Raised when a task to carry over is not one of the user's open this-week tasks.
 * @public
 */
export class ReviewsCarryInvalidException extends AppBaseException {
    readonly module = 'reviews';
    readonly statusCode = EnumReviewsStatusCodeError.carryInvalid;
    readonly statusCodeKey = EnumReviewsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('Only open this-week tasks can be carried over');
    }
}
