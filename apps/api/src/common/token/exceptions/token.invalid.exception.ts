import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumTokenStatusCodeError } from '@common/token/enums/token.status-code.enum';

/**
 * Raised when a token is forged, expired, malformed or issued for another audience.
 * @public
 */
export class TokenInvalidException extends AppBaseException {
    readonly module = 'token';
    readonly statusCode = EnumTokenStatusCodeError.invalid;
    readonly statusCodeKey = EnumTokenStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNAUTHORIZED;

    constructor(message = 'Token is invalid or expired', rawError?: unknown) {
        super(message, { rawError });
    }
}
