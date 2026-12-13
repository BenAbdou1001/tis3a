import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import type { TokenGoogleService } from '@common/token/services/token.google.service';
import { TokenService } from '@common/token/services/token.service';
import type { TokenPasswordUtil } from '@common/token/utils/token.password.util';
import {
    AuthLoginMaxFailures,
    AuthLoginMaxFailuresPerEmail,
} from '@modules/auth/constants/auth.constant';
import { AuthDomain } from '@modules/auth/domains/auth.domain';
import { AuthInvalidCredentialsException } from '@modules/auth/exceptions/auth.invalid-credentials.exception';
import { AuthRefreshInvalidException } from '@modules/auth/exceptions/auth.refresh-invalid.exception';
import { AuthRefreshReusedException } from '@modules/auth/exceptions/auth.refresh-reused.exception';
import { AuthTooManyAttemptsException } from '@modules/auth/exceptions/auth.too-many-attempts.exception';
import { AuthUseGoogleException } from '@modules/auth/exceptions/auth.use-google.exception';
import type { AuthRepository } from '@modules/auth/repositories/auth.repository';
import { AuthUtil } from '@modules/auth/utils/auth.util';
import { TokenInvalidException } from '@common/token/exceptions/token.invalid.exception';
import { TokenGoogleUnavailableException } from '@common/token/exceptions/token.google-unavailable.exception';
import type { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersEmailTakenException } from '@modules/users/exceptions/users.email-taken.exception';

describe('AuthDomain', () => {
    const repo = {
        insertRefreshToken: vi.fn(),
        revokeActiveRefreshToken: vi.fn(),
        findOneRefreshTokenByHash: vi.fn(),
        revokeFamily: vi.fn(),
    };
    const users = {
        findOneByEmail: vi.fn(),
        createWithPassword: vi.fn(),
        resolveGoogleUser: vi.fn(),
        getOneById: vi.fn(),
    };
    const clock = { now: vi.fn() };
    // scrypt itself is covered by the token kit spec; here it only has to match
    const passwords = {
        hash: async (password: string) => `hash:${password}`,
        verify: async (password: string, stored: string | null | undefined) =>
            stored === `hash:${password}`,
    };
    const tokens = {
        mintRefreshToken: vi.fn(),
        hashToken: (t: string) => `h:${t}`,
        signAccessToken: vi.fn(),
    };
    const google = {
        createState: vi.fn(),
        createPkcePair: vi.fn(),
        buildAuthorizationUrl: vi.fn(),
        exchangeCode: vi.fn(),
        verifyIdToken: vi.fn(),
    };
    const database = {
        withTransaction: (cb: (tx: object) => unknown) => cb({}),
    };
    const build = (): AuthDomain =>
        new AuthDomain(
            repo as unknown as AuthRepository,
            new AuthUtil(),
            users as unknown as UsersDomain,
            tokens as unknown as TokenService,
            google as unknown as TokenGoogleService,
            passwords as unknown as TokenPasswordUtil,
            clock as unknown as ClockService,
            database as unknown as DatabaseService,
        );
    let domain: AuthDomain;
    const now = new Date('2026-12-02T10:00:00Z');
    const userRow = (passwordHash: string | null) => ({
        user: { id: 'u1', email: 'a@example.com', passwordHash },
        settings: {},
    });
    const login = (password: string, ip = '203.0.113.1') =>
        domain.login(
            { email: 'a@example.com', password, client: 'web' },
            null,
            ip,
        );
    const hash = 'hash:correct-password';

    beforeEach(() => {
        vi.resetAllMocks();
        domain = build();
        clock.now.mockReturnValue(now);
        tokens.mintRefreshToken.mockReturnValue({
            token: 'new',
            hash: 'h:new',
            expiresAt: new Date('2027-01-01'),
        });
        tokens.signAccessToken.mockResolvedValue('access');
    });

    describe('register', () => {
        const body = {
            email: 'a@example.com',
            password: 'correct-password',
            displayName: 'A',
            client: 'mobile' as const,
        };

        it('creates the user with a scrypt hash and opens a session', async () => {
            users.findOneByEmail.mockResolvedValue(null);
            users.createWithPassword.mockResolvedValue(userRow('x'));

            const session = await domain.register(body, 'agent');

            const created = users.createWithPassword.mock.calls[0]?.[0];
            expect(created.passwordHash).toBe('hash:correct-password');
            expect(session).toMatchObject({
                accessToken: 'access',
                refreshToken: 'new',
            });
            expect(repo.insertRefreshToken.mock.calls[0]?.[0]).toMatchObject({
                userId: 'u1',
                clientKind: 'mobile',
                tokenHash: 'h:new',
                userAgent: 'agent',
            });
        });

        it('refuses a taken email, and tells a Google-only account to use Google', async () => {
            users.findOneByEmail.mockResolvedValue(userRow('x'));
            await expect(domain.register(body, null)).rejects.toThrow(
                UsersEmailTakenException,
            );
            users.findOneByEmail.mockResolvedValue(userRow(null));
            await expect(domain.register(body, null)).rejects.toThrow(
                AuthUseGoogleException,
            );
            expect(users.createWithPassword).not.toHaveBeenCalled();
        });
    });

    describe('login', () => {
        it('signs in with the right password', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(hash));

            const session = await login('correct-password');

            expect(session.refreshToken).toBe('new');
        });

        it('answers a wrong password and an unknown email the same way', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(hash));
            await expect(login('wrong-password')).rejects.toThrow(
                AuthInvalidCredentialsException,
            );
            users.findOneByEmail.mockResolvedValue(null);
            await expect(login('whatever-password')).rejects.toThrow(
                AuthInvalidCredentialsException,
            );
        });

        it('answers a Google-only account with useGoogle', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(null));
            await expect(login('whatever-password')).rejects.toThrow(
                AuthUseGoogleException,
            );
        });

        it('locks after 10 failures, even for the right password, until the window ends', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(hash));
            for (let i = 0; i < AuthLoginMaxFailures; i += 1) {
                await expect(login('wrong-password')).rejects.toThrow(
                    AuthInvalidCredentialsException,
                );
            }

            const locked = await login('correct-password').catch(e => e);
            expect(locked).toBeInstanceOf(AuthTooManyAttemptsException);
            expect(locked.metadata).toEqual({ retryAfterSeconds: 900 });

            clock.now.mockReturnValue(new Date(now.getTime() + 15 * 60_000));
            await expect(login('correct-password')).resolves.toBeDefined();
        });

        it('lets at most 10 of many parallel guesses reach the password check', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(hash));
            const results = await Promise.all(
                Array.from({ length: 25 }, () =>
                    login('wrong-password').catch(e => e),
                ),
            );

            expect(
                results.filter(
                    e => e instanceof AuthInvalidCredentialsException,
                ),
            ).toHaveLength(AuthLoginMaxFailures);
            expect(
                results.filter(e => e instanceof AuthTooManyAttemptsException),
            ).toHaveLength(25 - AuthLoginMaxFailures);
        });

        it('does not lock the owner out from another IP', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(hash));
            for (let i = 0; i < AuthLoginMaxFailures; i += 1) {
                await login('wrong-password', '198.51.100.9').catch(
                    () => undefined,
                );
            }

            await expect(
                login('correct-password', '198.51.100.9'),
            ).rejects.toThrow(AuthTooManyAttemptsException);
            await expect(login('correct-password')).resolves.toBeDefined();
        });

        it('lets the IP of the last successful login past the per-email cap, not past its own counter', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(hash));
            await login('correct-password');
            for (let i = 0; i < AuthLoginMaxFailuresPerEmail; i += 1) {
                await login('wrong-password', `198.51.100.${i}`).catch(
                    () => undefined,
                );
            }

            await expect(
                login('correct-password', '192.0.2.7'),
            ).rejects.toThrow(AuthTooManyAttemptsException);
            await expect(login('correct-password')).resolves.toBeDefined();

            for (let i = 0; i < AuthLoginMaxFailures; i += 1) {
                await login('wrong-password').catch(() => undefined);
            }
            await expect(login('correct-password')).rejects.toThrow(
                AuthTooManyAttemptsException,
            );
        });

        it('counts one IPv6 /64 as one IP', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(hash));
            for (let i = 0; i < AuthLoginMaxFailures; i += 1) {
                await login('wrong-password', `2001:db8:1:2::${i + 1}`).catch(
                    () => undefined,
                );
            }

            await expect(
                login('correct-password', '2001:db8:1:2:ffff::1'),
            ).rejects.toThrow(AuthTooManyAttemptsException);
        });

        it('locks the email for every IP once all IPs together fail 50 times', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(hash));
            for (let i = 0; i < AuthLoginMaxFailuresPerEmail; i += 1) {
                await expect(
                    login('wrong-password', `198.51.100.${i}`),
                ).rejects.toThrow(AuthInvalidCredentialsException);
            }

            await expect(login('correct-password')).rejects.toThrow(
                AuthTooManyAttemptsException,
            );
        });

        it('forgets earlier failures after a success', async () => {
            users.findOneByEmail.mockResolvedValue(userRow(hash));
            for (let i = 0; i < AuthLoginMaxFailures - 1; i += 1) {
                await login('wrong-password').catch(() => undefined);
            }
            await login('correct-password');
            for (let i = 0; i < AuthLoginMaxFailures - 1; i += 1) {
                await expect(login('wrong-password')).rejects.toThrow(
                    AuthInvalidCredentialsException,
                );
            }
        });
    });

    describe('refresh', () => {
        const active = { userId: 'u1', familyId: 'f1' };

        it('rotates inside the same family', async () => {
            repo.revokeActiveRefreshToken.mockResolvedValue(active);
            users.getOneById.mockResolvedValue(userRow(hash));

            const session = await domain.refresh('web', 'old', 'agent');

            expect(
                repo.revokeActiveRefreshToken.mock.calls[0]?.slice(0, 2),
            ).toEqual(['h:old', now]);
            expect(repo.insertRefreshToken.mock.calls[0]?.[0]).toMatchObject({
                userId: 'u1',
                familyId: 'f1',
                tokenHash: 'h:new',
                clientKind: 'web',
            });
            expect(session.refreshToken).toBe('new');
        });

        it('revokes the whole family when a revoked token is presented', async () => {
            repo.revokeActiveRefreshToken.mockResolvedValue(null);
            repo.findOneRefreshTokenByHash.mockResolvedValue({
                ...active,
                revokedAt: now,
            });

            await expect(domain.refresh('web', 'old', null)).rejects.toThrow(
                AuthRefreshReusedException,
            );
            expect(repo.revokeFamily).toHaveBeenCalledWith('u1', 'f1', now);
            expect(repo.insertRefreshToken).not.toHaveBeenCalled();
        });

        it('refuses an unknown, expired or missing token without revoking anything', async () => {
            repo.revokeActiveRefreshToken.mockResolvedValue(null);
            repo.findOneRefreshTokenByHash.mockResolvedValue(null);
            await expect(domain.refresh('web', 'x', null)).rejects.toThrow(
                AuthRefreshInvalidException,
            );
            repo.findOneRefreshTokenByHash.mockResolvedValue({
                ...active,
                revokedAt: null,
            });
            await expect(domain.refresh('web', 'x', null)).rejects.toThrow(
                AuthRefreshInvalidException,
            );
            await expect(
                domain.refresh('web', undefined, null),
            ).rejects.toThrow(AuthRefreshInvalidException);
            expect(repo.revokeFamily).not.toHaveBeenCalled();
        });
    });

    describe('logout', () => {
        it('revokes the family of a known token', async () => {
            repo.findOneRefreshTokenByHash.mockResolvedValue({
                userId: 'u1',
                familyId: 'f1',
            });
            await domain.logout('t');
            expect(repo.revokeFamily).toHaveBeenCalledWith('u1', 'f1', now);
        });

        it('does nothing for an unknown or missing token', async () => {
            repo.findOneRefreshTokenByHash.mockResolvedValue(null);
            await domain.logout('t');
            await domain.logout(undefined);
            expect(repo.revokeFamily).not.toHaveBeenCalled();
        });
    });

    describe('google', () => {
        const profile = {
            sub: 'g-1',
            email: 'G@Example.com',
            emailVerified: true,
            name: 'Ghada',
            picture: 'https://img.example/g.png',
        };
        const cookie = 'the-state.the-verifier';
        const callback = (state: string | undefined = 'the-state') =>
            domain.googleCallback({ code: 'code', state }, cookie, 'agent');

        beforeEach(() => {
            google.exchangeCode.mockResolvedValue('id-token');
            google.verifyIdToken.mockResolvedValue(profile);
            users.resolveGoogleUser.mockResolvedValue(userRow(null));
        });

        it('starts with fresh state and a PKCE pair, kept in the cookie value', () => {
            google.createState.mockReturnValue('st');
            google.createPkcePair.mockReturnValue({
                verifier: 'ver',
                challenge: 'chal',
            });
            google.buildAuthorizationUrl.mockReturnValue('https://google/auth');

            expect(domain.googleAuthorization()).toEqual({
                url: 'https://google/auth',
                cookie: 'st.ver',
            });
            expect(google.buildAuthorizationUrl).toHaveBeenCalledWith(
                'st',
                'chal',
            );
        });

        it('lets "Google is not configured" through as the kit raises it', () => {
            google.createPkcePair.mockReturnValue({
                verifier: 'v',
                challenge: 'c',
            });
            google.buildAuthorizationUrl.mockImplementation(() => {
                throw new TokenGoogleUnavailableException();
            });

            expect(() => domain.googleAuthorization()).toThrow(
                TokenGoogleUnavailableException,
            );
        });

        it('signs in a web user: exchange with the verifier, resolve, session cookies material', async () => {
            const session = await callback();

            expect(google.exchangeCode).toHaveBeenCalledWith(
                'code',
                'the-verifier',
            );
            expect(users.resolveGoogleUser).toHaveBeenCalledWith({
                sub: 'g-1',
                email: 'G@Example.com',
                emailVerified: true,
                displayName: 'Ghada',
                avatarUrl: 'https://img.example/g.png',
            });
            expect(session).toMatchObject({
                accessToken: 'access',
                refreshToken: 'new',
            });
            expect(repo.insertRefreshToken.mock.calls[0]?.[0]).toMatchObject({
                clientKind: 'web',
                userAgent: 'agent',
            });
        });

        it.each([
            [
                'a state that does not match',
                { code: 'c', state: 'other' },
                cookie,
            ],
            ['no state', { code: 'c' }, cookie],
            ['no code', { state: 'the-state' }, cookie],
            [
                'an error from Google',
                { error: 'access_denied', state: 'the-state', code: 'c' },
                cookie,
            ],
            ['no oauth cookie', { code: 'c', state: 'the-state' }, undefined],
            [
                'a malformed oauth cookie',
                { code: 'c', state: 'the-state' },
                'nodot',
            ],
        ])(
            'answers null and never calls Google for %s',
            async (_name, query, oauth) => {
                await expect(
                    domain.googleCallback(query, oauth, null),
                ).resolves.toBeNull();
                expect(google.exchangeCode).not.toHaveBeenCalled();
                expect(google.verifyIdToken).not.toHaveBeenCalled();
            },
        );

        it.each([
            [
                'Google refuses the code',
                () =>
                    google.exchangeCode.mockRejectedValue(
                        new TokenInvalidException(),
                    ),
            ],
            [
                'Google is down',
                () =>
                    google.exchangeCode.mockRejectedValue(
                        new TokenGoogleUnavailableException(),
                    ),
            ],
            [
                'the ID token is invalid',
                () =>
                    google.verifyIdToken.mockRejectedValue(
                        new TokenInvalidException(),
                    ),
            ],
            [
                'the account cannot be resolved',
                () =>
                    users.resolveGoogleUser.mockRejectedValue(
                        new UsersEmailTakenException(),
                    ),
            ],
        ])('answers null when %s', async (_name, arrange) => {
            arrange();
            await expect(callback()).resolves.toBeNull();
            expect(repo.insertRefreshToken).not.toHaveBeenCalled();
        });

        it('mobile: verifies the ID token, resolves the user and opens a mobile session', async () => {
            const session = await domain.googleToken('id-token', 'agent');

            expect(google.verifyIdToken).toHaveBeenCalledWith('id-token');
            expect(session.refreshToken).toBe('new');
            expect(repo.insertRefreshToken.mock.calls[0]?.[0]).toMatchObject({
                clientKind: 'mobile',
            });
        });

        it('mobile: lets an invalid token and an unlisted audience through as the kit raises them', async () => {
            google.verifyIdToken.mockRejectedValue(new TokenInvalidException());

            await expect(domain.googleToken('x', null)).rejects.toThrow(
                TokenInvalidException,
            );
            expect(users.resolveGoogleUser).not.toHaveBeenCalled();
        });
    });
});
