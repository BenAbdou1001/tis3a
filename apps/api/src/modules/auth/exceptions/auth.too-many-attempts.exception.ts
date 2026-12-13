import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumAuthStatusCodeError } from '@modules/auth/enums/auth.status-code.enum';

/**
 * Raised when an email has too many failed logins, or too many reset requests, inside the window.
 * @public
 */
export class AuthTooManyAttemptsException extends AppBaseException {
    readonly module = 'auth';
    readonly statusCode = EnumAuthStatusCodeError.tooManyAttempts;
    readonly statusCodeKey = EnumAuthStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.TOO_MANY_REQUESTS;

    constructor(
        retryAfterSeconds: number,
        message = 'Too many failed sign-in attempts',
    ) {
        super(message, {
            metadata: { retryAfterSeconds },
        });
    }
}
