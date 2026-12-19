import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumHabitsStatusCodeError } from '@modules/habits/enums/habits.status-code.enum';

/**
 * Raised when the habit is already checked off today.
 * @public
 */
export class HabitsAlreadyCheckedException extends AppBaseException {
    readonly module = 'habits';
    readonly statusCode = EnumHabitsStatusCodeError.alreadyChecked;
    readonly statusCodeKey = EnumHabitsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('Habit already checked today');
    }
}
