import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumClosesStatusCodeError } from '@modules/closes/enums/closes.status-code.enum';

/**
 * Raised when the close does not exist or belongs to another user.
 * @public
 */
export class ClosesNotFoundException extends AppBaseException {
    readonly module = 'closes';
    readonly statusCode = EnumClosesStatusCodeError.notFound;
    readonly statusCodeKey = EnumClosesStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Close not found');
    }
}
