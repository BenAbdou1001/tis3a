import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumHealthStatusCodeError } from '@modules/health/enums/health.status-code.enum';

/**
 * Raised when PostgreSQL does not answer the readiness check in time.
 * @public
 */
export class HealthNotReadyException extends AppBaseException {
    readonly module = 'health';
    readonly statusCode = EnumHealthStatusCodeError.notReady;
    readonly statusCodeKey = EnumHealthStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.SERVICE_UNAVAILABLE;

    constructor(rawError?: unknown) {
        super('Database is not ready', { rawError });
    }
}
