import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumPushStatusCodeError } from '@common/push/enums/push.status-code.enum';

/**
 * Raised when a push channel is used without its credentials (the VAPID keys for Web Push).
 * @public
 */
export class PushMisconfiguredException extends AppBaseException {
    readonly module = 'push';
    readonly statusCode = EnumPushStatusCodeError.misconfigured;
    readonly statusCodeKey = EnumPushStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.SERVICE_UNAVAILABLE;

    constructor() {
        super('Push notifications are not configured');
    }
}
