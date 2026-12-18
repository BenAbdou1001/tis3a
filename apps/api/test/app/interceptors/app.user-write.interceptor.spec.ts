import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';
import { AppUserWriteInterceptor } from '@app/interceptors/app.user-write.interceptor';
import type { CacheService } from '@common/cache/services/cache.service';

describe('AppUserWriteInterceptor', () => {
    const cache = { clearUser: vi.fn() };
    const interceptor = new AppUserWriteInterceptor(
        cache as unknown as CacheService,
    );
    const context = (method: string, userId?: string) =>
        ({
            switchToHttp: () => ({
                getRequest: () => ({
                    method,
                    headers: {},
                    user: userId ? { id: userId, permissions: [] } : undefined,
                }),
            }),
        }) as unknown as ExecutionContext;
    const handler = (fail = false): CallHandler => ({
        handle: () => (fail ? throwError(() => new Error('no')) : of('ok')),
    });

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('clears the user cache after a write, before the answer is read', async () => {
        await expect(
            lastValueFrom(
                interceptor.intercept(context('POST', 'u1'), handler()),
            ),
        ).resolves.toBe('ok');

        expect(cache.clearUser).toHaveBeenCalledWith('u1');
    });

    it('clears it after a failed write too', async () => {
        await expect(
            lastValueFrom(
                interceptor.intercept(context('DELETE', 'u1'), handler(true)),
            ),
        ).rejects.toThrow('no');

        expect(cache.clearUser).toHaveBeenCalledWith('u1');
    });

    it('leaves the cache alone on a read or without a user', async () => {
        await lastValueFrom(
            interceptor.intercept(context('GET', 'u1'), handler()),
        );
        await lastValueFrom(interceptor.intercept(context('POST'), handler()));

        expect(cache.clearUser).not.toHaveBeenCalled();
    });
});
