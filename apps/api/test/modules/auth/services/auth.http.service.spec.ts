import type { Mock } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import type { AuthDomain } from '@modules/auth/domains/auth.domain';
import type {
    IAuthCookieWriter,
    IAuthRedirectWriter,
} from '@modules/auth/interfaces/auth.interface';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';
import { AuthUtil } from '@modules/auth/utils/auth.util';
import { UsersUtil } from '@modules/users/utils/users.util';

describe('AuthHttpService', () => {
    const authDomain = {
        register: vi.fn(),
        login: vi.fn(),
        refresh: vi.fn(),
        logout: vi.fn(),
        googleAuthorization: vi.fn(),
        googleCallback: vi.fn(),
        googleToken: vi.fn(),
        forgotPassword: vi.fn(),
        resetPassword: vi.fn(),
        verifyEmail: vi.fn(),
    };
    const config = {
        apiOrigin: 'https://api.example.com',
        accessTtl: 900,
        refreshTtl: 2592000,
    };
    const service = new AuthHttpService(
        {
            getOrThrow: (key: string) =>
                key === 'app.cors'
                    ? { origin: 'https://app.example.com' }
                    : config,
        } as unknown as ConfigService,
        authDomain as unknown as AuthDomain,
        new AuthUtil(),
        new UsersUtil(),
    );
    const session = {
        user: {
            user: {
                id: 'u1',
                email: 'a@example.com',
                emailVerifiedAt: null,
                displayName: 'A',
                avatarUrl: null,
                locale: 'ar',
                onboardedAt: null,
                passwordHash: 'h',
                googleSub: null,
            },
            settings: {
                lat: null,
                lng: null,
                city: null,
                countryCode: null,
                timezone: null,
                calcMethod: 'isna',
                madhab: 'shafi',
                highLatRule: 'middle_of_the_night',
                weekStartDow: 0,
                weeklyTargetMinutes: 1140,
                theme: 'system',
            },
        },
        accessToken: 'access',
        refreshToken: 'refresh',
    };
    const writer = (): IAuthCookieWriter & {
        cookie: Mock;
        clearCookie: Mock;
    } => ({ cookie: vi.fn(), clearCookie: vi.fn() }) as never;
    const login = { email: 'a@example.com', password: 'secret-password' };

    beforeEach(() => {
        vi.resetAllMocks();
        authDomain.login.mockResolvedValue(session);
        authDomain.refresh.mockResolvedValue(session);
    });

    it('web: sets three cookies and returns no tokens', async () => {
        const response = writer();
        const result = await service.login(
            { ...login, client: 'web' },
            'agent',
            '203.0.113.1',
            response,
        );

        expect(result.data.tokens).toBeNull();
        expect(result.data.user.id).toBe('u1');
        expect(response.cookie.mock.calls.map(call => call[0])).toEqual([
            'tis3a_at',
            'tis3a_rt',
            'tis3a_csrf',
        ]);
        expect(response.cookie.mock.calls[0]?.[2].secure).toBe(true);
    });

    it('mobile: returns the tokens and sets no cookie', async () => {
        const response = writer();
        const result = await service.login(
            { ...login, client: 'mobile' },
            undefined,
            '203.0.113.1',
            response,
        );

        expect(result.data.tokens).toEqual({
            accessToken: 'access',
            refreshToken: 'refresh',
        });
        expect(response.cookie).not.toHaveBeenCalled();
        expect(authDomain.login).toHaveBeenCalledWith(
            { ...login, client: 'mobile' },
            null,
            '203.0.113.1',
        );
    });

    it('refresh reads the cookie for web and the body for mobile', async () => {
        await service.refresh(
            { client: 'web', refreshToken: 'ignored' },
            'a=1; tis3a_rt=from-cookie',
            undefined,
            writer(),
        );
        await service.refresh(
            { client: 'mobile', refreshToken: 'from-body' },
            'tis3a_rt=ignored',
            undefined,
            writer(),
        );

        expect(
            authDomain.refresh.mock.calls.map(call => call.slice(0, 2)),
        ).toEqual([
            ['web', 'from-cookie'],
            ['mobile', 'from-body'],
        ]);
    });

    it('web logout revokes and clears the three cookies; mobile clears nothing', async () => {
        const web = writer();
        await service.logout({ client: 'web' }, 'tis3a_rt=t', web);
        const mobile = writer();
        await service.logout(
            { client: 'mobile', refreshToken: 't' },
            undefined,
            mobile,
        );

        expect(authDomain.logout.mock.calls).toEqual([['t'], ['t']]);
        expect(
            web.clearCookie.mock.calls.map(call => [call[0], call[1].path]),
        ).toEqual([
            ['tis3a_at', '/'],
            ['tis3a_rt', '/v1/auth'],
            ['tis3a_csrf', '/'],
        ]);
        expect(mobile.clearCookie).not.toHaveBeenCalled();
    });

    describe('google', () => {
        const redirecting = (): IAuthRedirectWriter & {
            cookie: Mock;
            clearCookie: Mock;
            redirect: Mock;
        } =>
            ({
                cookie: vi.fn(),
                clearCookie: vi.fn(),
                redirect: vi.fn(),
            }) as never;
        const onboarded = (at: Date | null) => ({
            ...session,
            user: {
                ...session.user,
                user: { ...session.user.user, onboardedAt: at },
            },
        });

        it('start: sets the 10-minute oauth cookie and redirects to Google', () => {
            authDomain.googleAuthorization.mockReturnValue({
                url: 'https://google/auth',
                cookie: 'st.ver',
            });
            const response = redirecting();

            service.googleStart(response);

            expect(response.cookie).toHaveBeenCalledWith(
                'tis3a_oauth',
                'st.ver',
                expect.objectContaining({
                    httpOnly: true,
                    path: '/v1/auth/google',
                    maxAge: 600_000,
                }),
            );
            expect(response.redirect).toHaveBeenCalledWith(
                302,
                'https://google/auth',
            );
        });

        it.each([
            ['a new user', null, 'https://app.example.com/onboarding'],
            ['an onboarded user', new Date(), 'https://app.example.com/today'],
        ])(
            'callback: %s gets cookies and goes to %s',
            async (_name, at, target) => {
                authDomain.googleCallback.mockResolvedValue(onboarded(at));
                const response = redirecting();

                await service.googleCallback(
                    { code: 'c', state: 's' },
                    'tis3a_oauth=st.ver; other=1',
                    'agent',
                    response,
                );

                expect(authDomain.googleCallback).toHaveBeenCalledWith(
                    { code: 'c', state: 's' },
                    'st.ver',
                    'agent',
                );
                expect(response.cookie.mock.calls.map(call => call[0])).toEqual(
                    ['tis3a_at', 'tis3a_rt', 'tis3a_csrf'],
                );
                expect(response.clearCookie.mock.calls[0]?.[0]).toBe(
                    'tis3a_oauth',
                );
                expect(response.redirect).toHaveBeenCalledWith(302, target);
            },
        );

        it('callback: any failure clears the oauth cookie, sets no session and goes to the login page', async () => {
            authDomain.googleCallback.mockResolvedValue(null);
            const response = redirecting();

            await service.googleCallback({}, undefined, undefined, response);

            expect(response.clearCookie.mock.calls[0]?.[0]).toBe('tis3a_oauth');
            expect(response.cookie).not.toHaveBeenCalled();
            expect(response.redirect).toHaveBeenCalledWith(
                302,
                'https://app.example.com/login?error=google',
            );
        });

        it('token: returns the tokens in the body for mobile', async () => {
            authDomain.googleToken.mockResolvedValue(session);

            const result = await service.googleToken({ idToken: 'x' }, 'agent');

            expect(authDomain.googleToken).toHaveBeenCalledWith('x', 'agent');
            expect(result.data.tokens).toEqual({
                accessToken: 'access',
                refreshToken: 'refresh',
            });
        });
    });

    it('forgot passes only the email to the domain and returns nothing', async () => {
        await expect(
            service.forgotPassword({ email: 'a@example.com' }),
        ).resolves.toBeUndefined();

        expect(authDomain.forgotPassword).toHaveBeenCalledWith('a@example.com');
    });

    it('reset signs in like login: web gets cookies, mobile gets tokens', async () => {
        authDomain.resetPassword.mockResolvedValue(session);
        const web = writer();
        const webResult = await service.resetPassword(
            { token: 't', password: 'brand-new-password', client: 'web' },
            'agent',
            web,
        );
        const mobile = writer();
        const mobileResult = await service.resetPassword(
            { token: 't', password: 'brand-new-password', client: 'mobile' },
            undefined,
            mobile,
        );

        expect(webResult.data.tokens).toBeNull();
        expect(web.cookie).toHaveBeenCalledTimes(3);
        expect(mobileResult.data.tokens).toEqual({
            accessToken: 'access',
            refreshToken: 'refresh',
        });
        expect(mobile.cookie).not.toHaveBeenCalled();
        expect(authDomain.resetPassword.mock.calls[1]?.[1]).toBeNull();
    });

    it('verify passes the token to the domain', async () => {
        await service.verifyEmail({ token: 'raw' });

        expect(authDomain.verifyEmail).toHaveBeenCalledWith('raw');
    });
});
