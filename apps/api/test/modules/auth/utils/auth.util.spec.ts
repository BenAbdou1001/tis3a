import {
    AuthLoginMaxFailures,
    AuthLoginWindowMs,
} from '@modules/auth/constants/auth.constant';
import type { IAuthSession } from '@modules/auth/interfaces/auth.interface';
import { AuthUtil } from '@modules/auth/utils/auth.util';

describe('AuthUtil', () => {
    const util = new AuthUtil();
    const session = {
        accessToken: 'access',
        refreshToken: 'refresh',
    } as IAuthSession;
    const me = { id: 'u1' } as never;

    describe('lockout', () => {
        it('starts a window on the first failure and counts inside it', () => {
            const first = util.registerFailure(undefined, 1000);
            expect(first).toEqual({ count: 1, windowStart: 1000 });
            expect(util.registerFailure(first, 5000)).toEqual({
                count: 2,
                windowStart: 1000,
            });
        });

        it('starts over once the window has ended', () => {
            const old = { count: 9, windowStart: 0 };
            expect(util.registerFailure(old, AuthLoginWindowMs)).toEqual({
                count: 1,
                windowStart: AuthLoginWindowMs,
            });
        });

        it.each([
            // count, now (ms), expected retry-after seconds
            [AuthLoginMaxFailures - 1, 1000, 0],
            [AuthLoginMaxFailures, 1000, 899],
            [AuthLoginMaxFailures + 3, 0, 900],
            [AuthLoginMaxFailures, AuthLoginWindowMs, 0],
        ])('count %i at %ims retries after %is', (count, now, expected) => {
            expect(util.retryAfterSeconds({ count, windowStart: 0 }, now)).toBe(
                expected,
            );
        });

        it('is not locked without a counter', () => {
            expect(util.retryAfterSeconds(undefined, 0)).toBe(0);
        });

        it('knows when a counter expired', () => {
            const entry = { count: 1, windowStart: 0 };
            expect(util.isExpired(entry, AuthLoginWindowMs - 1)).toBe(false);
            expect(util.isExpired(entry, AuthLoginWindowMs)).toBe(true);
        });
    });

    describe('mapSession', () => {
        it('puts tokens in the body for mobile only', () => {
            expect(util.mapSession(me, session, 'mobile')).toEqual({
                user: me,
                tokens: { accessToken: 'access', refreshToken: 'refresh' },
            });
            expect(util.mapSession(me, session, 'web').tokens).toBeNull();
        });
    });

    describe('sessionCookies', () => {
        const cookies = util.sessionCookies(session, {
            secure: true,
            accessTtl: 900,
            refreshTtl: 2592000,
            csrf: 'csrf-value',
        });

        it('sets the three cookies with the documented paths and lifetimes', () => {
            expect(
                cookies.map(c => [c.name, c.options.path, c.options.maxAge]),
            ).toEqual([
                ['tis3a_at', '/', 900_000],
                ['tis3a_rt', '/v1/auth', 2_592_000_000],
                ['tis3a_csrf', '/', 2_592_000_000],
            ]);
        });

        it('is HttpOnly except the CSRF cookie, always Lax, Secure as asked', () => {
            expect(cookies.map(c => c.options.httpOnly)).toEqual([
                true,
                true,
                false,
            ]);
            expect(cookies.every(c => c.options.sameSite === 'lax')).toBe(true);
            expect(cookies.every(c => c.options.secure)).toBe(true);
            expect(cookies[2]?.value).toBe('csrf-value');
        });
    });

    describe('google redirect', () => {
        it('splits state and verifier at the first dot', () => {
            expect(util.parseOauthCookie('st.ver.with.dots')).toEqual({
                state: 'st',
                verifier: 'ver.with.dots',
            });
        });

        it.each([undefined, '', 'nodot', '.verifier', 'state.'])(
            'reads %j as no state',
            value => {
                expect(util.parseOauthCookie(value)).toBeNull();
            },
        );

        it('matches the state exactly and never an empty one', () => {
            expect(util.stateMatches('abc', 'abc')).toBe(true);
            expect(util.stateMatches('abd', 'abc')).toBe(false);
            expect(util.stateMatches('ab', 'abc')).toBe(false);
            expect(util.stateMatches(undefined, 'abc')).toBe(false);
            expect(util.stateMatches('', '')).toBe(false);
        });

        it('keeps the oauth cookie HttpOnly, Lax, 10 minutes, on the google path', () => {
            const cookie = util.oauthCookie('st.ver', true);

            expect(cookie.name).toBe('tis3a_oauth');
            expect(cookie.options).toEqual({
                httpOnly: true,
                secure: true,
                sameSite: 'lax',
                path: '/v1/auth/google',
                maxAge: 600_000,
            });
        });
    });

    describe('googleProfile', () => {
        const base = {
            sub: 'g',
            email: 'ghada@example.com',
            emailVerified: true,
        };

        it('maps the profile', () => {
            expect(
                util.googleProfile({ ...base, name: ' Ghada ', picture: 'p' }),
            ).toEqual({
                sub: 'g',
                email: 'ghada@example.com',
                emailVerified: true,
                displayName: 'Ghada',
                avatarUrl: 'p',
            });
        });

        it('falls back to the email local part and caps the name at 80', () => {
            expect(util.googleProfile(base).displayName).toBe('ghada');
            expect(util.googleProfile(base).avatarUrl).toBeNull();
            expect(
                util.googleProfile({ ...base, name: 'x'.repeat(200) })
                    .displayName,
            ).toHaveLength(80);
        });
    });
});
