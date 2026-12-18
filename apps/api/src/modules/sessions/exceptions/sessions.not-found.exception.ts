import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSessionsStatusCodeError } from '@modules/sessions/enums/sessions.status-code.enum';

/**
 * Raised when the session, or an area, sub-category or task sent with one, is not the user's.
 * @public
 */
export class SessionsNotFoundException extends AppBaseException {
    readonly module = 'sessions';
    readonly statusCode = EnumSessionsStatusCodeError.notFound;
    readonly statusCodeKey = EnumSessionsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Session, area, sub-category or task not found');
    }
}
