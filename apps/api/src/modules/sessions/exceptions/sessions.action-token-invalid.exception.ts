import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSessionsStatusCodeError } from '@modules/sessions/enums/sessions.status-code.enum';

/**
 * Raised when a reminder's action token is unknown, used, older than 5 minutes, or its timer is gone.
 * @public
 */
export class SessionsActionTokenInvalidException extends AppBaseException {
    readonly module = 'sessions';
    readonly statusCode = EnumSessionsStatusCodeError.actionTokenInvalid;
    readonly statusCodeKey = EnumSessionsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNAUTHORIZED;

    constructor() {
        super('This action has expired');
    }
}
