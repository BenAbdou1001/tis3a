import {
    applyDecorators,
    createParamDecorator,
    SetMetadata,
} from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import {
    ApiBearerAuth,
    ApiCookieAuth,
    ApiForbiddenResponse,
    ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
    AppPermissionMetaKey,
    AppPublicMetaKey,
} from '@app/constants/app.constant';
import { AppUnauthorizedException } from '@app/exceptions/app.unauthorized.exception';
import type {
    IAppRequest,
    IAppRequestUser,
} from '@app/interfaces/app.interface';

/**
 * Options for the `@AppPublic` decorator.
 * @public
 */
export interface IAppPublicOptions {
    reason: string;
}

/**
 * Marks a route or controller as reachable without a signed-in user.
 * @public
 */
export const AppPublic = (
    options?: IAppPublicOptions,
): MethodDecorator & ClassDecorator =>
    SetMetadata(AppPublicMetaKey, options ?? true);

/**
 * Requires every listed permission on top of being signed in.
 * @public
 */
export const AppPermission = (
    ...permissions: string[]
): MethodDecorator & ClassDecorator =>
    applyDecorators(
        SetMetadata(AppPermissionMetaKey, permissions),
        ApiBearerAuth(),
        ApiCookieAuth('tis3a_at'),
        ApiUnauthorizedResponse({ description: 'Not signed in.' }),
        ApiForbiddenResponse({
            description: `Requires: ${permissions.join(', ')}`,
        }),
    );

/**
 * Injects the signed-in user (set by AppAuthGuard) into a controller method.
 * @public
 */
export const AppUser = createParamDecorator(
    (_data: unknown, context: ExecutionContext): IAppRequestUser => {
        const user = context.switchToHttp().getRequest<IAppRequest>().user;
        if (!user) {
            throw new AppUnauthorizedException();
        }

        return user;
    },
);
