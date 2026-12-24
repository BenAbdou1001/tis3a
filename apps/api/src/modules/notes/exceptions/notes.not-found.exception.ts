import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumNotesStatusCodeError } from '@modules/notes/enums/notes.status-code.enum';

/**
 * Raised when the note, or the area sent with it, is not an active one of the user.
 * @public
 */
export class NotesNotFoundException extends AppBaseException {
    readonly module = 'notes';
    readonly statusCode = EnumNotesStatusCodeError.notFound;
    readonly statusCodeKey = EnumNotesStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Note or area not found');
    }
}
