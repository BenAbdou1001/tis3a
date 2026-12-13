import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { AuthClient } from '@tis3a/contracts';
import type { IUsersWithSettings } from '@modules/users/interfaces/users.interface';
import type { authTokensTable } from '@modules/auth/tables/auth.auth-tokens.table';
import type { refreshTokensTable } from '@modules/auth/tables/auth.refresh-tokens.table';

export type IAuthRefreshToken = InferSelectModel<typeof refreshTokensTable>;
export type IAuthRefreshTokenCreate = Omit<
    InferInsertModel<typeof refreshTokensTable>,
    'id' | 'createdAt' | 'revokedAt' | 'clientKind'
> & { clientKind: AuthClient };

export type IAuthToken = InferSelectModel<typeof authTokensTable>;
export type IAuthTokenCreate = Omit<
    InferInsertModel<typeof authTokensTable>,
    'id' | 'createdAt' | 'usedAt'
>;
export type IAuthTokenPurpose = IAuthToken['purpose'];

/** A ready-to-send email: subject, plain text and simple HTML. */
export interface IAuthEmail {
    subject: string;
    text: string;
    html: string;
}

/** A user with the tokens just issued for them. */
export interface IAuthSession {
    user: IUsersWithSettings;
    accessToken: string;
    refreshToken: string;
}

/** Failure counter of one email inside the current window. */
export interface IAuthLoginFailures {
    count: number;
    windowStart: number;
}

export interface IAuthCookieOptions {
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'lax';
    path: string;
}

export interface IAuthCookie {
    name: string;
    value: string;
    options: IAuthCookieOptions & { maxAge: number };
}

/** The part of the Express response that redirects a browser. */
export interface IAuthRedirectWriter extends IAuthCookieWriter {
    redirect(status: number, url: string): unknown;
}

/** What the Google redirect needs from the browser and gives back. */
export interface IAuthGoogleStart {
    url: string;
    /** `state.verifier`, for the short-lived `tis3a_oauth` cookie. */
    cookie: string;
}

/** The part of the Express response the HTTP service writes cookies with. */
export interface IAuthCookieWriter {
    cookie(
        name: string,
        value: string,
        options: IAuthCookie['options'],
    ): unknown;
    clearCookie(name: string, options: IAuthCookieOptions): unknown;
}
