import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumTokenStatusCodeError } from '@common/token/enums/token.status-code.enum';

/**
 * Raised when Google cannot be reached or is not configured.
 * @public
 */
export class TokenGoogleUnavailableException extends AppBaseException {
    readonly module = 'token';
    readonly statusCode = EnumTokenStatusCodeError.googleUnavailable;
    readonly statusCodeKey = EnumTokenStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.SERVICE_UNAVAILABLE;

    constructor(rawError?: unknown) {
        super('Google is unavailable', { rawError });
    }
}
