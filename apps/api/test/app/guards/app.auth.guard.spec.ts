import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';
import { AppAuthGuard } from '@app/guards/app.auth.guard';

describe('AppAuthGuard', () => {
    const reflector = { getAllAndOverride: vi.fn() };
    const guard = new AppAuthGuard(reflector as unknown as Reflector);
    const context = {
        getHandler: () => undefined,
        getClass: () => undefined,
    } as unknown as ExecutionContext;

    it('denies a route by default', () => {
        reflector.getAllAndOverride.mockReturnValue(undefined);

        expect(() => guard.canActivate(context)).toThrow(
            AppUnauthorizedException,
        );
    });

    it('lets @AppPublic routes through', () => {
        reflector.getAllAndOverride.mockReturnValue({ reason: 'test' });

        expect(guard.canActivate(context)).toBe(true);
    });
});
