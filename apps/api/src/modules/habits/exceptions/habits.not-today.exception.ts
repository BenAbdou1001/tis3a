import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumHabitsStatusCodeError } from '@modules/habits/enums/habits.status-code.enum';

/**
 * Raised when an undo finds no check of the day, or the day is neither today nor yesterday before today's Isha.
 * @public
 */
export class HabitsNotTodayException extends AppBaseException {
    readonly module = 'habits';
    readonly statusCode = EnumHabitsStatusCodeError.notToday;
    readonly statusCodeKey = EnumHabitsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('Only a check of today, or of yesterday until Isha, can change');
    }
}
