import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumWeeksStatusCodeError } from '@modules/weeks/enums/weeks.status-code.enum';

/**
 * Never raised: Weeks has no error of its own (a bad week is `plans.weekInvalid`). Kept because check:arch
 * requires an exceptions/ folder in every module.
 * @public
 */
export class WeeksNotFoundException extends AppBaseException {
    readonly module = 'weeks';
    readonly statusCode = EnumWeeksStatusCodeError.notFound;
    readonly statusCodeKey = EnumWeeksStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Weeks not found');
    }
}
