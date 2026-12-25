import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumClosesStatusCodeError } from '@modules/closes/enums/closes.status-code.enum';

/**
 * Raised when Isha of the next day has passed: the day can no longer be closed or undone.
 * @public
 */
export class ClosesLockedException extends AppBaseException {
    readonly module = 'closes';
    readonly statusCode = EnumClosesStatusCodeError.locked;
    readonly statusCodeKey = EnumClosesStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('The day locked at Isha of the next day');
    }
}
