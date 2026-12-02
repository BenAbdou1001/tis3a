import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppPublicMetaKey } from '@app/constants/app.constant';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';

/**
 * Default-deny guard: every route is refused unless it carries `@AppPublic()`.
 * Authentication is not built yet; once it is, this guard sets `request.user` from a verified token.
 */
@Injectable()
export class AppAuthGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const isPublic = this.reflector.getAllAndOverride<unknown>(
            AppPublicMetaKey,
            [context.getHandler(), context.getClass()],
        );
        if (isPublic) {
            return true;
        }

        throw new AppUnauthorizedException();
    }
}
