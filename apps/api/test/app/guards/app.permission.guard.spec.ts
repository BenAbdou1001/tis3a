import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
    AppPermissionMetaKey,
    AppPublicMetaKey,
} from '@app/constants/app.constant';
import { AppForbiddenException } from '@app/exceptions/app.forbidden.exception';
import { AppPermissionGuard } from '@app/guards/app.permission.guard';

describe('AppPermissionGuard', () => {
    const meta = new Map<string, unknown>();
    const reflector = { getAllAndOverride: (key: string) => meta.get(key) };
    const guard = new AppPermissionGuard(reflector as unknown as Reflector);
    const contextFor = (permissions: string[]): ExecutionContext =>
        ({
            getHandler: () => undefined,
            getClass: () => undefined,
            switchToHttp: () => ({
                getRequest: () => ({ user: { id: 'u', permissions } }),
            }),
        }) as unknown as ExecutionContext;

    beforeEach(() => meta.clear());

    it('allows a signed-in user on a route that declares no permission', () => {
        expect(guard.canActivate(contextFor([]))).toBe(true);
    });

    it('allows public routes', () => {
        meta.set(AppPublicMetaKey, true);
        meta.set(AppPermissionMetaKey, ['x']);

        expect(guard.canActivate(contextFor([]))).toBe(true);
    });

    it('requires every declared permission', () => {
        meta.set(AppPermissionMetaKey, ['a', 'b']);

        expect(() => guard.canActivate(contextFor(['a']))).toThrow(
            AppForbiddenException,
        );
        expect(guard.canActivate(contextFor(['a', 'b']))).toBe(true);
    });
});
