import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumUsersStatusCodeError } from '@modules/users/enums/users.status-code.enum';

/**
 * Raised when the user does not exist.
 * @public
 */
export class UsersNotFoundException extends AppBaseException {
    readonly module = 'users';
    readonly statusCode = EnumUsersStatusCodeError.notFound;
    readonly statusCodeKey = EnumUsersStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('User not found');
    }
}
