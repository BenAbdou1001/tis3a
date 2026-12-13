import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumUsersStatusCodeError } from '@modules/users/enums/users.status-code.enum';

/**
 * Raised when Google sign-in matches a password account whose email is not verified yet.
 * @public
 */
export class UsersEmailUnverifiedException extends AppBaseException {
    readonly module = 'users';
    readonly statusCode = EnumUsersStatusCodeError.emailUnverified;
    readonly statusCodeKey = EnumUsersStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super(
            'Verify this email with your password before signing in with Google',
        );
    }
}
