import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumAreasStatusCodeError } from '@modules/areas/enums/areas.status-code.enum';

/**
 * Raised when another active area of the user already has this name (case-insensitive).
 * @public
 */
export class AreasNameTakenException extends AppBaseException {
    readonly module = 'areas';
    readonly statusCode = EnumAreasStatusCodeError.nameTaken;
    readonly statusCodeKey = EnumAreasStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor() {
        super('An area with this name already exists');
    }
}
