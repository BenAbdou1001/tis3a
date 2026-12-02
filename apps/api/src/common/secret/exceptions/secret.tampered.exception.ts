import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumSecretStatusCodeError } from '@common/secret/enums/secret.status-code.enum';

/**
 * Raised when secret decryption fails due to tampered ciphertext or bad key.
 * @public
 */
export class SecretTamperedException extends AppBaseException {
    readonly module = 'secret';
    readonly statusCode = EnumSecretStatusCodeError.tampered;
    readonly statusCodeKey = EnumSecretStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.INTERNAL_SERVER_ERROR;

    constructor(message = 'Failed to decrypt secret payload') {
        super(message);
    }
}
