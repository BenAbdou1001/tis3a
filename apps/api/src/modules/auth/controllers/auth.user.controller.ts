import { Controller, Headers, Put, Res } from '@nestjs/common';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { AuthChangePasswordRequestSchema } from '@modules/auth/dtos/request/auth.change-password.request.dto';
import type { AuthChangePasswordRequestDto } from '@modules/auth/dtos/request/auth.change-password.request.dto';
import { AuthSessionResponseSchema } from '@modules/auth/dtos/response/auth.session.response.dto';
import type { AuthSessionResponseDto } from '@modules/auth/dtos/response/auth.session.response.dto';
import type { IAuthCookieWriter } from '@modules/auth/interfaces/auth.interface';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';

/** Under `/me`, not `/auth`: clients refresh an expired access token for every path but `/auth`. */
@Controller({ version: '1', path: '/me' })
export class AuthUserController {
    constructor(private readonly authHttpService: AuthHttpService) {}

    @Put('/password')
    @ApiSuccessResponse(
        'Change the password, end every session and start a new one here',
        AuthSessionResponseSchema,
        200,
    )
    async changePassword(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: AuthChangePasswordRequestSchema })
        body: AuthChangePasswordRequestDto,
        @Headers('user-agent') userAgent: string | undefined,
        @Res({ passthrough: true }) response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        return this.authHttpService.changePassword(
            user.id,
            body,
            userAgent,
            response,
        );
    }
}
