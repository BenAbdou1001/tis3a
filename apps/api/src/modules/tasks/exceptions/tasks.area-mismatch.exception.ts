import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumTasksStatusCodeError } from '@modules/tasks/enums/tasks.status-code.enum';

/**
 * Raised when the task's sub-category belongs to another area than the task's.
 * @public
 */
export class TasksAreaMismatchException extends AppBaseException {
    readonly module = 'tasks';
    readonly statusCode = EnumTasksStatusCodeError.areaMismatch;
    readonly statusCodeKey = EnumTasksStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The sub-category belongs to another area');
    }
}
