import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumAccountStatusCodeError } from '@modules/account/enums/account.status-code.enum';

/**
 * Raised when an account deletion is not confirmed with the exact phrase.
 * @public
 */
export class AccountConfirmationMismatchException extends AppBaseException {
    readonly module = 'account';
    readonly statusCode = EnumAccountStatusCodeError.confirmationMismatch;
    readonly statusCodeKey = EnumAccountStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The confirmation phrase does not match');
    }
}
