import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumClosesStatusCodeError } from '@modules/closes/enums/closes.status-code.enum';

/**
 * Raised before the day's Isha.
 * @public
 */
export class ClosesTooEarlyException extends AppBaseException {
    readonly module = 'closes';
    readonly statusCode = EnumClosesStatusCodeError.tooEarly;
    readonly statusCodeKey = EnumClosesStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The day can be closed after Isha');
    }
}
