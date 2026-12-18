import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumTodayStatusCodeError } from '@modules/today/enums/today.status-code.enum';

/**
 * Never raised: Today has no error of its own (guides/backend/exceptions-status-codes.md). Kept because check:arch
 * requires an exceptions/ folder in every module.
 * @public
 */
export class TodayNotFoundException extends AppBaseException {
    readonly module = 'today';
    readonly statusCode = EnumTodayStatusCodeError.notFound;
    readonly statusCodeKey = EnumTodayStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Today not found');
    }
}
