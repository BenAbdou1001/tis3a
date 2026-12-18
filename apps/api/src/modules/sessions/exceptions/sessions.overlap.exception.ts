import { HttpStatus } from '@nestjs/common';
import type { SessionOverlapMetadata } from '@tis3a/contracts';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSessionsStatusCodeError } from '@modules/sessions/enums/sessions.status-code.enum';

/**
 * Raised when a session would overlap another one of the user; `metadata.session` is that session.
 * @public
 */
export class SessionsOverlapException extends AppBaseException {
    readonly module = 'sessions';
    readonly statusCode = EnumSessionsStatusCodeError.overlap;
    readonly statusCodeKey = EnumSessionsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor(metadata: SessionOverlapMetadata) {
        super('The session overlaps another one', {
            metadata: { ...metadata },
        });
    }
}
