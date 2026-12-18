import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSessionsStatusCodeError } from '@modules/sessions/enums/sessions.status-code.enum';

/**
 * Raised when a logged session would end after now.
 * @public
 */
export class SessionsInFutureException extends AppBaseException {
    readonly module = 'sessions';
    readonly statusCode = EnumSessionsStatusCodeError.inFuture;
    readonly statusCodeKey = EnumSessionsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The session ends in the future');
    }
}
