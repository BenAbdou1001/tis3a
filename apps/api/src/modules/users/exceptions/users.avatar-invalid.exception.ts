import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumUsersStatusCodeError } from '@modules/users/enums/users.status-code.enum';

/**
 * Raised when the uploaded profile picture is not a JPEG.
 * @public
 */
export class UsersAvatarInvalidException extends AppBaseException {
    readonly module = 'users';
    readonly statusCode = EnumUsersStatusCodeError.avatarInvalid;
    readonly statusCodeKey = EnumUsersStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The picture is not a JPEG');
    }
}
