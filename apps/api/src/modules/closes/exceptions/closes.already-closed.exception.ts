import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumClosesStatusCodeError } from '@modules/closes/enums/closes.status-code.enum';

/**
 * Raised when the day already has a close.
 * @public
 */
export class ClosesAlreadyClosedException extends AppBaseException {
    readonly module = 'closes';
    readonly statusCode = EnumClosesStatusCodeError.alreadyClosed;
    readonly statusCodeKey = EnumClosesStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The day is already closed');
    }
}
