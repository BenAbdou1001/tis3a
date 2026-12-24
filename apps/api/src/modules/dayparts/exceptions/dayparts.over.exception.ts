import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumDaypartsStatusCodeError } from '@modules/dayparts/enums/dayparts.status-code.enum';

/**
 * Raised when the block to divide is already over.
 * @public
 */
export class DaypartsOverException extends AppBaseException {
    readonly module = 'dayparts';
    readonly statusCode = EnumDaypartsStatusCodeError.over;
    readonly statusCodeKey = EnumDaypartsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The block is over');
    }
}
