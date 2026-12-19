import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumHabitsStatusCodeError } from '@modules/habits/enums/habits.status-code.enum';

/**
 * Raised when an undo finds no check of today: only today's check can be undone.
 * @public
 */
export class HabitsNotTodayException extends AppBaseException {
    readonly module = 'habits';
    readonly statusCode = EnumHabitsStatusCodeError.notToday;
    readonly statusCodeKey = EnumHabitsStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('Only a check of today can be undone');
    }
}
