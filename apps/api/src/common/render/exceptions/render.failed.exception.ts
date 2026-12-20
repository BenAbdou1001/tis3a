import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumRenderStatusCodeError } from '@common/render/enums/render.status-code.enum';

/**
 * Raised when an image could not be rendered (after its retries, for a queued one).
 * @public
 */
export class RenderFailedException extends AppBaseException {
    readonly module = 'render';
    readonly statusCode = EnumRenderStatusCodeError.failed;
    readonly statusCodeKey = EnumRenderStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.SERVICE_UNAVAILABLE;

    constructor() {
        super('The image could not be rendered');
    }
}
