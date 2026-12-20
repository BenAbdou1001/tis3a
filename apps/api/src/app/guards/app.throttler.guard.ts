import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { ThrottlerLimitDetail } from '@nestjs/throttler';
import { AppTooManyRequestsException } from '@app/exceptions/app.too-many-requests.exception';

/**
 * The throttler guard with a 429 in the error envelope; the `Retry-After` header is set by the base guard.
 * Registered after `AppAuthGuard`, so the default policy can track the signed-in user.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
    protected override throwThrottlingException(
        _context: unknown,
        { timeToBlockExpire }: ThrottlerLimitDetail,
    ): Promise<void> {
        throw new AppTooManyRequestsException(timeToBlockExpire);
    }
}
