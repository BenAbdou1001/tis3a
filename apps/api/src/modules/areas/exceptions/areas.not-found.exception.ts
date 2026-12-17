import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumAreasStatusCodeError } from '@modules/areas/enums/areas.status-code.enum';

/**
 * Raised when the area, or a sub-category id sent with it, is not an active one of the user.
 * @public
 */
export class AreasNotFoundException extends AppBaseException {
    readonly module = 'areas';
    readonly statusCode = EnumAreasStatusCodeError.notFound;
    readonly statusCodeKey = EnumAreasStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.NOT_FOUND;

    constructor() {
        super('Area not found');
    }
}
