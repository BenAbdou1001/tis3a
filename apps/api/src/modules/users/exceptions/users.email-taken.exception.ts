import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumUsersStatusCodeError } from '@modules/users/enums/users.status-code.enum';

/**
 * Raised when an account with this email already exists.
 * @public
 */
export class UsersEmailTakenException extends AppBaseException {
    readonly module = 'users';
    readonly statusCode = EnumUsersStatusCodeError.emailTaken;
    readonly statusCodeKey = EnumUsersStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Email already registered');
    }
}
