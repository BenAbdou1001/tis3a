import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumBlocksStatusCodeError } from '@modules/blocks/enums/blocks.status-code.enum';

/**
 * Raised when the saved layout is not exactly the ten block names, each once.
 * @public
 */
export class BlocksInvalidLayoutException extends AppBaseException {
    readonly module = 'blocks';
    readonly statusCode = EnumBlocksStatusCodeError.invalidLayout;
    readonly statusCodeKey = EnumBlocksStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The layout must hold each of the ten blocks exactly once');
    }
}
