import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthClient } from '@tis3a/contracts';
import { AppRefreshCookie } from '@app/constants/app.constant';
import { parseCookies } from '@app/utils/app.request.util';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import type { ITokenConfig } from '@configs/token.config';
import { AuthRefreshCookiePath } from '@modules/auth/constants/auth.constant';
import { AuthDomain } from '@modules/auth/domains/auth.domain';
import type { AuthLoginRequestDto } from '@modules/auth/dtos/request/auth.login.request.dto';
import type { AuthLogoutRequestDto } from '@modules/auth/dtos/request/auth.logout.request.dto';
import type { AuthRefreshRequestDto } from '@modules/auth/dtos/request/auth.refresh.request.dto';
import type { AuthRegisterRequestDto } from '@modules/auth/dtos/request/auth.register.request.dto';
import type { AuthSessionResponseDto } from '@modules/auth/dtos/response/auth.session.response.dto';
import type {
    IAuthCookieWriter,
    IAuthSession,
} from '@modules/auth/interfaces/auth.interface';
import { AuthUtil } from '@modules/auth/utils/auth.util';
import { UsersUtil } from '@modules/users/utils/users.util';

@Injectable()
export class AuthHttpService {
    private readonly config: ITokenConfig;

    constructor(
        configService: ConfigService,
        private readonly authDomain: AuthDomain,
        private readonly authUtil: AuthUtil,
        private readonly usersUtil: UsersUtil,
    ) {
        this.config = configService.getOrThrow<ITokenConfig>('token');
    }

    private answer(
        session: IAuthSession,
        client: AuthClient,
        response: IAuthCookieWriter,
    ): IResponseReturn<AuthSessionResponseDto> {
        if (client === 'web') {
            const cookies = this.authUtil.sessionCookies(session, {
                secure: this.config.apiOrigin.startsWith('https:'),
                accessTtl: this.config.accessTtl,
                refreshTtl: this.config.refreshTtl,
                csrf: randomBytes(32).toString('base64url'),
            });
            for (const { name, value, options } of cookies) {
                response.cookie(name, value, options);
            }
        }

        return {
            data: this.authUtil.mapSession(
                this.usersUtil.mapMe(session.user.user, session.user.settings),
                session,
                client,
            ),
        };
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
            const secure = this.config.apiOrigin.startsWith('https:');
            response.clearCookie(
                'tis3a_at',
                this.authUtil.cookieOptions(secure),
            );
            response.clearCookie(
                'tis3a_rt',
                this.authUtil.cookieOptions(secure, AuthRefreshCookiePath),
            );
            response.clearCookie('tis3a_csrf', {
                ...this.authUtil.cookieOptions(secure),
                httpOnly: false,
            });
        }
    }
}
