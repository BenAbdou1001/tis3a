import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumDaypartsStatusCodeError } from '@modules/dayparts/enums/dayparts.status-code.enum';

/**
 * Raised when the block does not exist today, or an area sent with it is not an active one of the user.
 * @public
 */
export class DaypartsNotFoundException extends AppBaseException {
    readonly module = 'dayparts';
    readonly statusCode = EnumDaypartsStatusCodeError.notFound;
    readonly statusCodeKey = EnumDaypartsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Block or area not found');
    }
}
