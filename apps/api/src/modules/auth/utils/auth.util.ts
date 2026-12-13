import { Injectable } from '@nestjs/common';
import type { AuthClient, AuthSessionResponse, MeDto } from '@tis3a/contracts';
import {
    AuthLoginMaxFailures,
    AuthLoginWindowMs,
    AuthRefreshCookiePath,
} from '@modules/auth/constants/auth.constant';
import type {
    IAuthCookie,
    IAuthCookieOptions,
    IAuthLoginFailures,
    IAuthSession,
} from '@modules/auth/interfaces/auth.interface';

export interface IAuthCookieSettings {
    secure: boolean;
    accessTtl: number;
    refreshTtl: number;
    csrf: string;
}

@Injectable()
export class AuthUtil {
    /** Counts one failure; a window that has ended starts over. */
    registerFailure(
        current: IAuthLoginFailures | undefined,
        nowMs: number,
    ): IAuthLoginFailures {
        if (!current || nowMs - current.windowStart >= AuthLoginWindowMs) {
            return { count: 1, windowStart: nowMs };
        }

        return { count: current.count + 1, windowStart: current.windowStart };
    }

    /** Seconds until the counter allows another try; 0 when it is under `max`. */
    retryAfterSeconds(
        current: IAuthLoginFailures | undefined,
        nowMs: number,
        max = AuthLoginMaxFailures,
    ): number {
        if (!current || current.count < max) {
            return 0;
        }
        const remaining = current.windowStart + AuthLoginWindowMs - nowMs;

        return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
    }

    /** True once the window of a counter has ended. */
    isExpired(current: IAuthLoginFailures, nowMs: number): boolean {
        return nowMs - current.windowStart >= AuthLoginWindowMs;
    }

    /** Web gets cookies and no tokens in the body; mobile gets tokens and no cookies. */
    mapSession(
        me: MeDto,
        session: IAuthSession,
        client: AuthClient,
    ): AuthSessionResponse {
        return {
            user: me,
            tokens:
                client === 'mobile'
                    ? {
                          accessToken: session.accessToken,
                          refreshToken: session.refreshToken,
                      }
                    : null,
        };
    }

    cookieOptions(secure: boolean, path = '/'): IAuthCookieOptions {
        return { httpOnly: true, secure, sameSite: 'lax', path };
    }

    /** `tis3a_at` (/ , access ttl), `tis3a_rt` (/v1/auth, refresh ttl) and the readable `tis3a_csrf`. */
    sessionCookies(
        session: IAuthSession,
        settings: IAuthCookieSettings,
    ): IAuthCookie[] {
        const { secure, accessTtl, refreshTtl, csrf } = settings;

        return [
            {
                name: 'tis3a_at',
                value: session.accessToken,
                options: {
                    ...this.cookieOptions(secure),
                    maxAge: accessTtl * 1000,
                },
            },
            {
                name: 'tis3a_rt',
                value: session.refreshToken,
                options: {
                    ...this.cookieOptions(secure, AuthRefreshCookiePath),
                    maxAge: refreshTtl * 1000,
                },
            },
            {
                name: 'tis3a_csrf',
                value: csrf,
                options: {
                    ...this.cookieOptions(secure),
                    httpOnly: false,
                    maxAge: refreshTtl * 1000,
                },
            },
        ];
    }
}
