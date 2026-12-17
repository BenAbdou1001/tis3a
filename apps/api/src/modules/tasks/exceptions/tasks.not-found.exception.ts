import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumTasksStatusCodeError } from '@modules/tasks/enums/tasks.status-code.enum';

/**
 * Raised when the task, or the area or sub-category sent with it, is not an active one of the user.
 * @public
 */
export class TasksNotFoundException extends AppBaseException {
    readonly module = 'tasks';
    readonly statusCode = EnumTasksStatusCodeError.notFound;
    readonly statusCodeKey = EnumTasksStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Task, area or sub-category not found');
    }
}
