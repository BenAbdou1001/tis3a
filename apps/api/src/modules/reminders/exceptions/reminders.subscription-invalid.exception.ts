import { HttpStatus } from '@nestjs/common';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumRemindersStatusCodeError } from '@modules/reminders/enums/reminders.status-code.enum';

/**
 * Raised when a push subscription cannot be used: the server only posts over https to known push services.
 * @public
 */
export class RemindersSubscriptionInvalidException extends AppBaseException {
    readonly module = 'reminders';
    readonly statusCode = EnumRemindersStatusCodeError.subscriptionInvalid;
    readonly statusCodeKey = EnumRemindersStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.UNPROCESSABLE_ENTITY;

    constructor() {
        super('The push subscription endpoint is not a known push service');
    }
}
