import { Controller, Headers, HttpCode, Ip, Post, Res } from '@nestjs/common';
import { AppPublic } from '@app/decorators/app.decorator';
import {
    ApiNoContentResponse,
    ApiSuccessResponse,
} from '@app/decorators/app.swagger.decorator';
import { Body } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { AuthLoginRequestSchema } from '@modules/auth/dtos/request/auth.login.request.dto';
import type { AuthLoginRequestDto } from '@modules/auth/dtos/request/auth.login.request.dto';
import { AuthLogoutRequestSchema } from '@modules/auth/dtos/request/auth.logout.request.dto';
import type { AuthLogoutRequestDto } from '@modules/auth/dtos/request/auth.logout.request.dto';
import { AuthRefreshRequestSchema } from '@modules/auth/dtos/request/auth.refresh.request.dto';
import type { AuthRefreshRequestDto } from '@modules/auth/dtos/request/auth.refresh.request.dto';
import { AuthRegisterRequestSchema } from '@modules/auth/dtos/request/auth.register.request.dto';
import type { AuthRegisterRequestDto } from '@modules/auth/dtos/request/auth.register.request.dto';
import { AuthSessionResponseSchema } from '@modules/auth/dtos/response/auth.session.response.dto';
import type { AuthSessionResponseDto } from '@modules/auth/dtos/response/auth.session.response.dto';
import type { IAuthCookieWriter } from '@modules/auth/interfaces/auth.interface';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';

@Controller({ version: '1', path: '/auth' })
export class AuthPublicController {
    constructor(private readonly authHttpService: AuthHttpService) {}

    @Post('/register')
    @AppPublic({ reason: 'Creates the account that signs in' })
    @ApiSuccessResponse(
        'Sign up with email and password',
        AuthSessionResponseSchema,
        201,
    )
    async register(
        @Body({ schema: AuthRegisterRequestSchema })
        body: AuthRegisterRequestDto,
        @Headers('user-agent') userAgent: string | undefined,
        @Res({ passthrough: true }) response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        return this.authHttpService.register(body, userAgent, response);
    }

    @Post('/login')
    @HttpCode(200)
    @AppPublic({ reason: 'Signs the user in' })
    @ApiSuccessResponse(
        'Sign in with email and password',
        AuthSessionResponseSchema,
        200,
    )
    async login(
        @Body({ schema: AuthLoginRequestSchema }) body: AuthLoginRequestDto,
        @Headers('user-agent') userAgent: string | undefined,
        @Ip() ip: string,
        @Res({ passthrough: true }) response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        return this.authHttpService.login(body, userAgent, ip, response);
    }

    @Post('/refresh')
    @HttpCode(200)
    @AppPublic({ reason: 'Trades a refresh token for a new session' })
    @ApiSuccessResponse(
        'Rotate the refresh token',
        AuthSessionResponseSchema,
        200,
    )
    async refresh(
        @Body({ schema: AuthRefreshRequestSchema }) body: AuthRefreshRequestDto,
        @Headers('cookie') cookieHeader: string | undefined,
        @Headers('user-agent') userAgent: string | undefined,
        @Res({ passthrough: true }) response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        return this.authHttpService.refresh(
            body,
            cookieHeader,
            userAgent,
            response,
        );
    }

    @Post('/logout')
    @HttpCode(204)
    @AppPublic({ reason: 'Ends a session whose access token may have expired' })
    @ApiNoContentResponse('Revoke the token family and clear cookies', 204)
    async logout(
        @Body({ schema: AuthLogoutRequestSchema }) body: AuthLogoutRequestDto,
        @Headers('cookie') cookieHeader: string | undefined,
        @Res({ passthrough: true }) response: IAuthCookieWriter,
    ): Promise<void> {
        return this.authHttpService.logout(body, cookieHeader, response);
    }
}
