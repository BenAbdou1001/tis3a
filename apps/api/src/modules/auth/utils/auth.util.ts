import { Injectable } from '@nestjs/common';
import { safeEqual } from '@app/utils/app.request.util';
import type { ITokenGoogleProfile } from '@common/token/interfaces/token.interface';
import type { AuthClient, AuthSessionResponse, MeDto } from '@tis3a/contracts';
import {
    AuthLoginMaxFailures,
    AuthLoginWindowMs,
    AuthOauthCookiePath,
    AuthOauthTtlMs,
    AuthRefreshCookiePath,
} from '@modules/auth/constants/auth.constant';
import type { IUsersGoogleProfile } from '@modules/users/interfaces/users.interface';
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
        windowMs = AuthLoginWindowMs,
    ): IAuthLoginFailures {
        if (!current || nowMs - current.windowStart >= windowMs) {
            return { count: 1, windowStart: nowMs };
        }

        return { count: current.count + 1, windowStart: current.windowStart };
    }

    /** Seconds until the counter allows another try; 0 when it is under `max`. */
    retryAfterSeconds(
        current: IAuthLoginFailures | undefined,
        nowMs: number,
        max = AuthLoginMaxFailures,
        windowMs = AuthLoginWindowMs,
    ): number {
        if (!current || current.count < max) {
            return 0;
        }
        const remaining = current.windowStart + windowMs - nowMs;

        return remaining > 0 ? Math.ceil(remaining / 1000) : 0;
    }

    /** True once the window of a counter has ended. */
    isExpired(
        current: IAuthLoginFailures,
        nowMs: number,
        windowMs = AuthLoginWindowMs,
    ): boolean {
        return nowMs - current.windowStart >= windowMs;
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

    /** The three session cookies with the options that clear them (logout, account deletion). */
    clearedSessionCookies(
        secure: boolean,
    ): { name: string; options: IAuthCookieOptions }[] {
        return [
            { name: 'tis3a_at', options: this.cookieOptions(secure) },
            {
                name: 'tis3a_rt',
                options: this.cookieOptions(secure, AuthRefreshCookiePath),
            },
            {
                name: 'tis3a_csrf',
                options: { ...this.cookieOptions(secure), httpOnly: false },
            },
        ];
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

    /** `state.verifier` from the oauth cookie; null when it is missing or malformed. */
    parseOauthCookie(
        value: string | undefined,
    ): { state: string; verifier: string } | null {
        const dot = value?.indexOf('.') ?? -1;
        if (!value || dot < 1 || dot === value.length - 1) {
            return null;
        }

        return { state: value.slice(0, dot), verifier: value.slice(dot + 1) };
    }

    /** Constant-time; an empty or missing state never matches. */
    stateMatches(received: string | undefined, expected: string): boolean {
        return safeEqual(received, expected);
    }

    oauthCookie(value: string, secure: boolean): IAuthCookie {
        return {
            name: 'tis3a_oauth',
            value,
            options: {
                ...this.cookieOptions(secure, AuthOauthCookiePath),
                maxAge: AuthOauthTtlMs,
            },
        };
    }

    /** Google's profile as the users module wants it; the name falls back to the email's local part. */
    googleProfile(profile: ITokenGoogleProfile): IUsersGoogleProfile {
        const name = profile.name?.trim();

        return {
            sub: profile.sub,
            email: profile.email,
            emailVerified: profile.emailVerified,
            displayName: (name || profile.email.split('@')[0] || 'tis3a').slice(
                0,
                80,
            ),
            avatarUrl: profile.picture ?? null,
        };
    }
}
