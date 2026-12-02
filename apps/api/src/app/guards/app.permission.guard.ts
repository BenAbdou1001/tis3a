import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
    AppPermissionMetaKey,
    AppPublicMetaKey,
} from '@app/constants/app.constant';
import { AppForbiddenException } from '@app/exceptions/app.forbidden.exception';
import type { IAppRequest } from '@app/interfaces/app.interface';

/**
 * Runs after AppAuthGuard. A route with `@AppPermission(...)` needs every listed permission;
 * a route without one only needs a signed-in user.
 */
@Injectable()
export class AppPermissionGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const targets = [context.getHandler(), context.getClass()];
        if (
            this.reflector.getAllAndOverride<unknown>(AppPublicMetaKey, targets)
        ) {
            return true;
        }
        const required =
            this.reflector.getAllAndOverride<string[] | undefined>(
                AppPermissionMetaKey,
                targets,
            ) ?? [];
        if (required.length === 0) {
            return true;
        }
        const granted =
            context.switchToHttp().getRequest<IAppRequest>().user
                ?.permissions ?? [];
        if (required.every(p => granted.includes(p))) {
            return true;
        }

        throw new AppForbiddenException();
    }
}
