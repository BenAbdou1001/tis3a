import {
    Controller,
    Get,
    Headers,
    HttpCode,
    Ip,
    Post,
    Res,
} from '@nestjs/common';
import { AppPublic } from '@app/decorators/app.decorator';
import {
    ApiNoContentResponse,
    ApiRedirectResponse,
    ApiSuccessResponse,
} from '@app/decorators/app.swagger.decorator';
import { Body, Query } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { AuthForgotPasswordRequestSchema } from '@modules/auth/dtos/request/auth.forgot-password.request.dto';
import type { AuthForgotPasswordRequestDto } from '@modules/auth/dtos/request/auth.forgot-password.request.dto';
import { AuthResetPasswordRequestSchema } from '@modules/auth/dtos/request/auth.reset-password.request.dto';
import type { AuthResetPasswordRequestDto } from '@modules/auth/dtos/request/auth.reset-password.request.dto';
import { AuthVerifyEmailRequestSchema } from '@modules/auth/dtos/request/auth.verify-email.request.dto';
import type { AuthVerifyEmailRequestDto } from '@modules/auth/dtos/request/auth.verify-email.request.dto';
import { AuthGoogleCallbackRequestSchema } from '@modules/auth/dtos/request/auth.google-callback.request.dto';
import type { AuthGoogleCallbackRequestDto } from '@modules/auth/dtos/request/auth.google-callback.request.dto';
import { AuthGoogleTokenRequestSchema } from '@modules/auth/dtos/request/auth.google-token.request.dto';
import type { AuthGoogleTokenRequestDto } from '@modules/auth/dtos/request/auth.google-token.request.dto';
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
import type {
    IAuthCookieWriter,
    IAuthRedirectWriter,
} from '@modules/auth/interfaces/auth.interface';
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

    @Get('/google')
    @AppPublic({ reason: 'Starts the Google sign-in redirect' })
    @ApiRedirectResponse(
        'Redirect to Google with state and an S256 PKCE challenge',
    )
    googleStart(@Res() response: IAuthRedirectWriter): void {
        this.authHttpService.googleStart(response);
    }

    @Get('/google/callback')
    @AppPublic({ reason: 'Google redirects the browser back here' })
    @ApiRedirectResponse(
        'Finish the Google redirect and go back to the web app',
    )
    async googleCallback(
        @Query({ schema: AuthGoogleCallbackRequestSchema })
        query: AuthGoogleCallbackRequestDto,
        @Headers('cookie') cookieHeader: string | undefined,
        @Headers('user-agent') userAgent: string | undefined,
        @Res() response: IAuthRedirectWriter,
    ): Promise<void> {
        return this.authHttpService.googleCallback(
            query,
            cookieHeader,
            userAgent,
            response,
        );
    }

    @Post('/google/token')
    @HttpCode(200)
    @AppPublic({ reason: 'Mobile signs in with a Google ID token' })
    @ApiSuccessResponse(
        'Sign in with a Google ID token',
        AuthSessionResponseSchema,
        200,
    )
    async googleToken(
        @Body({ schema: AuthGoogleTokenRequestSchema })
        body: AuthGoogleTokenRequestDto,
        @Headers('user-agent') userAgent: string | undefined,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        return this.authHttpService.googleToken(body, userAgent);
    }

    @Post('/password/forgot')
    @HttpCode(202)
    @AppPublic({ reason: 'A signed-out user asks for a reset email' })
    @ApiNoContentResponse(
        'Send a reset email; the answer is the same for every address',
        202,
    )
    async forgotPassword(
        @Body({ schema: AuthForgotPasswordRequestSchema })
        body: AuthForgotPasswordRequestDto,
    ): Promise<void> {
        return this.authHttpService.forgotPassword(body);
    }

    @Post('/password/reset')
    @HttpCode(200)
    @AppPublic({ reason: 'The emailed link proves who is resetting' })
    @ApiSuccessResponse(
        'Set a new password with a reset token and sign in',
        AuthSessionResponseSchema,
        200,
    )
    async resetPassword(
        @Body({ schema: AuthResetPasswordRequestSchema })
        body: AuthResetPasswordRequestDto,
        @Headers('user-agent') userAgent: string | undefined,
        @Res({ passthrough: true }) response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        return this.authHttpService.resetPassword(body, userAgent, response);
    }

    @Post('/email/verify')
    @HttpCode(204)
    @AppPublic({ reason: 'The emailed link proves who is verifying' })
    @ApiNoContentResponse('Verify the email with a token', 204)
    async verifyEmail(
        @Body({ schema: AuthVerifyEmailRequestSchema })
        body: AuthVerifyEmailRequestDto,
    ): Promise<void> {
        return this.authHttpService.verifyEmail(body);
    }
}
