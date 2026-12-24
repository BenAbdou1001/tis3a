import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumNotesStatusCodeError } from '@modules/notes/enums/notes.status-code.enum';

/**
 * Raised when a general note becomes a task without an area to put it in.
 * @public
 */
export class NotesAreaRequiredException extends AppBaseException {
    readonly module = 'notes';
    readonly statusCode = EnumNotesStatusCodeError.areaRequired;
    readonly statusCodeKey = EnumNotesStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('A task needs an area');
    }
}
