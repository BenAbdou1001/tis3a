import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumUsersStatusCodeError } from '@modules/users/enums/users.status-code.enum';

/**
 * Raised when a feature needs the user's location and onboarding has not set it.
 * @public
 */
export class UsersSettingsIncompleteException extends AppBaseException {
    readonly module = 'users';
    readonly statusCode = EnumUsersStatusCodeError.settingsIncomplete;
    readonly statusCodeKey = EnumUsersStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('Location settings are incomplete');
    }
}
