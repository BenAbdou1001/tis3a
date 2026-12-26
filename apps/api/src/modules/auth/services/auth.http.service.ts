import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthClient } from '@tis3a/contracts';
import { AppRefreshCookie } from '@app/constants/app.constant';
import { parseCookies } from '@app/utils/app.request.util';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import type { IAppConfig } from '@configs/app.config';
import type { ITokenConfig } from '@configs/token.config';
import {
    AuthOauthCookie,
    AuthOauthCookiePath,
} from '@modules/auth/constants/auth.constant';
import { AuthDomain } from '@modules/auth/domains/auth.domain';
import type { AuthChangePasswordRequestDto } from '@modules/auth/dtos/request/auth.change-password.request.dto';
import type { AuthForgotPasswordRequestDto } from '@modules/auth/dtos/request/auth.forgot-password.request.dto';
import type { AuthGoogleCallbackRequestDto } from '@modules/auth/dtos/request/auth.google-callback.request.dto';
import type { AuthGoogleTokenRequestDto } from '@modules/auth/dtos/request/auth.google-token.request.dto';
import type { AuthLoginRequestDto } from '@modules/auth/dtos/request/auth.login.request.dto';
import type { AuthLogoutRequestDto } from '@modules/auth/dtos/request/auth.logout.request.dto';
import type { AuthRefreshRequestDto } from '@modules/auth/dtos/request/auth.refresh.request.dto';
import type { AuthRegisterRequestDto } from '@modules/auth/dtos/request/auth.register.request.dto';
import type { AuthResetPasswordRequestDto } from '@modules/auth/dtos/request/auth.reset-password.request.dto';
import type { AuthVerifyEmailRequestDto } from '@modules/auth/dtos/request/auth.verify-email.request.dto';
import type { AuthSessionResponseDto } from '@modules/auth/dtos/response/auth.session.response.dto';
import type {
    IAuthCookieWriter,
    IAuthRedirectWriter,
    IAuthSession,
} from '@modules/auth/interfaces/auth.interface';
import { AuthUtil } from '@modules/auth/utils/auth.util';
import { UsersUtil } from '@modules/users/utils/users.util';

@Injectable()
export class AuthHttpService {
    private readonly config: ITokenConfig;
    private readonly webOrigin: string;

    constructor(
        configService: ConfigService,
        private readonly authDomain: AuthDomain,
        private readonly authUtil: AuthUtil,
        private readonly usersUtil: UsersUtil,
    ) {
        this.config = configService.getOrThrow<ITokenConfig>('token');
        this.webOrigin =
            configService.getOrThrow<IAppConfig['cors']>('app.cors').origin;
    }

    private secure(): boolean {
        return this.config.apiOrigin.startsWith('https:');
    }

    private setSessionCookies(
        session: IAuthSession,
        response: IAuthCookieWriter,
    ): void {
        const cookies = this.authUtil.sessionCookies(session, {
            secure: this.secure(),
            accessTtl: this.config.accessTtl,
            refreshTtl: this.config.refreshTtl,
            csrf: randomBytes(32).toString('base64url'),
        });
        for (const { name, value, options } of cookies) {
            response.cookie(name, value, options);
        }
    }

    private mapSession(
        session: IAuthSession,
        client: AuthClient,
    ): IResponseReturn<AuthSessionResponseDto> {
        return {
            data: this.authUtil.mapSession(
                this.usersUtil.mapMe(session.user.user, session.user.settings),
                session,
                client,
            ),
        };
    }

    private answer(
        session: IAuthSession,
        client: AuthClient,
        response: IAuthCookieWriter,
    ): IResponseReturn<AuthSessionResponseDto> {
        if (client === 'web') {
            this.setSessionCookies(session, response);
        }

        return this.mapSession(session, client);
    }

    private presentedToken(
        body: AuthRefreshRequestDto | AuthLogoutRequestDto,
        cookieHeader: string | undefined,
    ): string | undefined {
        const { client } = body;

        return client === 'web'
            ? parseCookies(cookieHeader)[AppRefreshCookie]
            : body.refreshToken;
    }

    async register(
        body: AuthRegisterRequestDto,
        userAgent: string | undefined,
        response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        const { client } = body;
        const session = await this.authDomain.register(body, userAgent ?? null);

        return this.answer(session, client, response);
    }

    async login(
        body: AuthLoginRequestDto,
        userAgent: string | undefined,
        ip: string,
        response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        const { client } = body;
        const session = await this.authDomain.login(
            body,
            userAgent ?? null,
            ip,
        );

        return this.answer(session, client, response);
    }

    async refresh(
        body: AuthRefreshRequestDto,
        cookieHeader: string | undefined,
        userAgent: string | undefined,
        response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        const { client } = body;
        const session = await this.authDomain.refresh(
            client,
            this.presentedToken(body, cookieHeader),
            userAgent ?? null,
        );

        return this.answer(session, client, response);
    }

    async logout(
        body: AuthLogoutRequestDto,
        cookieHeader: string | undefined,
        response: IAuthCookieWriter,
    ): Promise<void> {
        const { client } = body;
        await this.authDomain.logout(this.presentedToken(body, cookieHeader));
        if (client === 'web') {
            for (const { name, options } of this.authUtil.clearedSessionCookies(
                this.secure(),
            )) {
                response.clearCookie(name, options);
            }
        }
    }

    googleStart(response: IAuthRedirectWriter): void {
        const { url, cookie } = this.authDomain.googleAuthorization();
        const { name, value, options } = this.authUtil.oauthCookie(
            cookie,
            this.secure(),
        );
        response.cookie(name, value, options);
        response.redirect(302, url);
    }

    /** Always a redirect, never JSON: the web login page on any failure, else the app. */
    async googleCallback(
        query: AuthGoogleCallbackRequestDto,
        cookieHeader: string | undefined,
        userAgent: string | undefined,
        response: IAuthRedirectWriter,
    ): Promise<void> {
        const session = await this.authDomain.googleCallback(
            query,
            parseCookies(cookieHeader)[AuthOauthCookie],
            userAgent ?? null,
        );
        response.clearCookie(
            AuthOauthCookie,
            this.authUtil.cookieOptions(this.secure(), AuthOauthCookiePath),
        );
        if (!session) {
            response.redirect(302, `${this.webOrigin}/login?error=google`);

            return;
        }
        this.setSessionCookies(session, response);
        const target = session.user.user.onboardedAt ? '/today' : '/onboarding';
        response.redirect(302, `${this.webOrigin}${target}`);
    }

    async googleToken(
        body: AuthGoogleTokenRequestDto,
        userAgent: string | undefined,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        const session = await this.authDomain.googleToken(
            body.idToken,
            userAgent ?? null,
        );

        return this.mapSession(session, 'mobile');
    }

    async forgotPassword(body: AuthForgotPasswordRequestDto): Promise<void> {
        await this.authDomain.forgotPassword(body.email);
    }

    async resetPassword(
        body: AuthResetPasswordRequestDto,
        userAgent: string | undefined,
        response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        const { client } = body;
        const session = await this.authDomain.resetPassword(
            body,
            userAgent ?? null,
        );

        return this.answer(session, client, response);
    }

    async changePassword(
        userId: string,
        body: AuthChangePasswordRequestDto,
        userAgent: string | undefined,
        response: IAuthCookieWriter,
    ): Promise<IResponseReturn<AuthSessionResponseDto>> {
        const { client } = body;
        const session = await this.authDomain.changePassword(
            userId,
            body,
            userAgent ?? null,
        );

        return this.answer(session, client, response);
    }

    async verifyEmail(body: AuthVerifyEmailRequestDto): Promise<void> {
        await this.authDomain.verifyEmail(body.token);
    }
}
