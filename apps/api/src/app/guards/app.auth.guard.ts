import { Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
    AppAccessCookie,
    AppCsrfCookie,
    AppCsrfHeader,
    AppPublicMetaKey,
    AppRefreshCookie,
} from '@app/constants/app.constant';
import { AppForbiddenException } from '@app/exceptions/app.forbidden.exception';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';
import type { IAppRequest } from '@app/interfaces/app.interface';
import {
    parseBearer,
    parseCookies,
    safeEqual,
} from '@app/utils/app.request.util';
import { TokenService } from '@common/token/services/token.service';

const SafeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Default-deny guard: a route needs a signed-in user unless it carries `@AppPublic()`.
 * Reads the bearer token, else the access cookie, and sets `request.user`.
 * Cookie-authenticated mutations (public routes included) must echo the CSRF cookie in a header.
 */
@Injectable()
export class AppAuthGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly tokenService: TokenService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<IAppRequest>();
        const bearer = parseBearer(request.headers.authorization);
        const cookies = parseCookies(request.headers.cookie);

        const viaCookie =
            !bearer &&
            Boolean(cookies[AppAccessCookie] ?? cookies[AppRefreshCookie]);
        if (
            viaCookie &&
            !SafeMethods.has(request.method.toUpperCase()) &&
            !safeEqual(request.headers[AppCsrfHeader], cookies[AppCsrfCookie])
        ) {
            throw new AppForbiddenException('CSRF token missing or invalid');
        }

        const isPublic = this.reflector.getAllAndOverride<unknown>(
            AppPublicMetaKey,
            [context.getHandler(), context.getClass()],
        );
        if (isPublic) {
            return true;
        }

        const token = bearer ?? cookies[AppAccessCookie];
        if (!token) {
            throw new AppUnauthorizedException();
        }
        request.user = {
            id: await this.tokenService.verifyAccessToken(token),
            permissions: [],
        };

        return true;
    }
}
