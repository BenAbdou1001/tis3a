import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumReviewsStatusCodeError } from '@modules/reviews/enums/reviews.status-code.enum';

/**
 * Raised when the week's wrap-up is already completed.
 * @public
 */
export class ReviewsAlreadyCompletedException extends AppBaseException {
    readonly module = 'reviews';
    readonly statusCode = EnumReviewsStatusCodeError.alreadyCompleted;
    readonly statusCodeKey = EnumReviewsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The week is already wrapped up');
    }
}
