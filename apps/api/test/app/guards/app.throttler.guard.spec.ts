import type { ExecutionContext } from '@nestjs/common';
import type { ThrottlerLimitDetail } from '@nestjs/throttler';
import { AppTooManyRequestsException } from '@app/exceptions/app.too-many-requests.exception';
import { AppThrottlerGuard } from '@app/guards/app.throttler.guard';

class ProbeGuard extends AppThrottlerGuard {
    fire(timeToBlockExpire: number): Promise<void> {
        return this.throwThrottlingException(
            {} as ExecutionContext,
            {
                timeToBlockExpire,
            } as ThrottlerLimitDetail,
        );
    }
}

describe('AppThrottlerGuard', () => {
    it('throws the 429 envelope exception with the retry time in seconds', () => {
        const guard = Object.create(ProbeGuard.prototype) as ProbeGuard;

        expect(() => guard.fire(42)).toThrow(AppTooManyRequestsException);
        try {
            void guard.fire(42);
        } catch (error) {
            expect(error).toMatchObject({
                httpStatus: 429,
                module: 'app',
                statusCodeKey: 'tooManyRequests',
                metadata: { retryAfterSeconds: 42 },
            });
        }
    });
});
