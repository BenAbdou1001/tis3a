import { HttpStatus } from '@nestjs/common';
import { EnumAppStatusCodeError } from '@app/enums/app.status-code.enum';
import { AppBaseException } from '@app/exceptions/app.base.exception';

/**
 * Raised by the throttler guard when a caller exceeds a rate-limit policy (NFR-10).
 * @public
 */
export class AppTooManyRequestsException extends AppBaseException {
    readonly module = 'app';
    readonly statusCode = EnumAppStatusCodeError.tooManyRequests;
    readonly statusCodeKey = EnumAppStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.TOO_MANY_REQUESTS;

    constructor(retryAfterSeconds: number, message = 'Too many requests') {
        super(message, { metadata: { retryAfterSeconds } });
    }
}
