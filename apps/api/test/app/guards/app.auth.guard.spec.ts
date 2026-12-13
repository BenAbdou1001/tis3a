import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppForbiddenException } from '@app/exceptions/app.forbidden.exception';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';
import { AppAuthGuard } from '@app/guards/app.auth.guard';
import type { IAppRequest } from '@app/interfaces/app.interface';
import { TokenInvalidException } from '@common/token/exceptions/token.invalid.exception';
import type { TokenService } from '@common/token/services/token.service';

describe('AppAuthGuard', () => {
    const reflector = { getAllAndOverride: vi.fn() };
    const tokens = { verifyAccessToken: vi.fn() };
    const guard = new AppAuthGuard(
        reflector as unknown as Reflector,
        tokens as unknown as TokenService,
    );

    const run = (
        method: string,
        headers: IAppRequest['headers'],
    ): { result: Promise<boolean>; request: IAppRequest } => {
        const request: IAppRequest = { method, headers };
        const context = {
            getHandler: () => undefined,
            getClass: () => undefined,
            switchToHttp: () => ({ getRequest: () => request }),
        } as unknown as ExecutionContext;

        return { result: guard.canActivate(context), request };
    };

    beforeEach(() => {
        vi.resetAllMocks();
        reflector.getAllAndOverride.mockReturnValue(undefined);
        tokens.verifyAccessToken.mockResolvedValue('u1');
    });

    it('denies a route by default', async () => {
        await expect(run('GET', {}).result).rejects.toThrow(
            AppUnauthorizedException,
        );
    });

    it('lets @AppPublic routes through without a token', async () => {
        reflector.getAllAndOverride.mockReturnValue({ reason: 'test' });

        await expect(run('GET', {}).result).resolves.toBe(true);
    });

    it('authenticates a bearer token and sets request.user', async () => {
        const { result, request } = run('POST', {
            authorization: 'Bearer tok',
        });

        await expect(result).resolves.toBe(true);
        expect(tokens.verifyAccessToken).toHaveBeenCalledWith('tok');
        expect(request.user).toEqual({ id: 'u1', permissions: [] });
    });

    it('prefers the bearer token over the cookie', async () => {
        await run('GET', { authorization: 'Bearer b', cookie: 'tis3a_at=c' })
            .result;

        expect(tokens.verifyAccessToken).toHaveBeenCalledWith('b');
    });

    it('authenticates the access cookie on a GET without CSRF', async () => {
        await expect(run('GET', { cookie: 'tis3a_at=c' }).result).resolves.toBe(
            true,
        );
        expect(tokens.verifyAccessToken).toHaveBeenCalledWith('c');
    });

    it('refuses a cookie POST without the CSRF header (403) and with a wrong one', async () => {
        const cookie = 'tis3a_at=c; tis3a_csrf=secret';

        await expect(run('POST', { cookie }).result).rejects.toThrow(
            AppForbiddenException,
        );
        await expect(
            run('DELETE', { cookie, 'x-csrf-token': 'other1' }).result,
        ).rejects.toThrow(AppForbiddenException);
        await expect(
            run('POST', { cookie, 'x-csrf-token': 'secret' }).result,
        ).resolves.toBe(true);
    });

    it('needs no CSRF header with a bearer token', async () => {
        await expect(
            run('POST', { authorization: 'Bearer tok', cookie: 'tis3a_csrf=x' })
                .result,
        ).resolves.toBe(true);
    });

    it('checks CSRF on a public mutation that carries the refresh cookie', async () => {
        reflector.getAllAndOverride.mockReturnValue({ reason: 'refresh' });

        await expect(
            run('POST', { cookie: 'tis3a_rt=r' }).result,
        ).rejects.toThrow(AppForbiddenException);
        await expect(run('POST', {}).result).resolves.toBe(true);
    });

    it('propagates a forged or expired token as 401', async () => {
        tokens.verifyAccessToken.mockRejectedValue(new TokenInvalidException());

        await expect(
            run('GET', { authorization: 'Bearer bad' }).result,
        ).rejects.toThrow(TokenInvalidException);
    });
});
