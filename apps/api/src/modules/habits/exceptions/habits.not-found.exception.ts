import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumHabitsStatusCodeError } from '@modules/habits/enums/habits.status-code.enum';

/**
 * Raised when the habit is not an active one of the user (missing, archived or someone else's).
 * @public
 */
export class HabitsNotFoundException extends AppBaseException {
    readonly module = 'habits';
    readonly statusCode = EnumHabitsStatusCodeError.notFound;
    readonly statusCodeKey = EnumHabitsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Habit not found');
    }
}
