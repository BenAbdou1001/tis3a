import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSessionsStatusCodeError } from '@modules/sessions/enums/sessions.status-code.enum';

/**
 * Raised when the user has no running timer, or the discarded one is past its 5 s restore window.
 * @public
 */
export class SessionsNoTimerException extends AppBaseException {
    readonly module = 'sessions';
    readonly statusCode = EnumSessionsStatusCodeError.noTimer;
    readonly statusCodeKey = EnumSessionsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('No timer');
    }
}
