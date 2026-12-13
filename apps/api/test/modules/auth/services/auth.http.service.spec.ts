import type { Mock } from 'vitest';
import type { ConfigService } from '@nestjs/config';
import type { AuthDomain } from '@modules/auth/domains/auth.domain';
import type { IAuthCookieWriter } from '@modules/auth/interfaces/auth.interface';
import { AuthHttpService } from '@modules/auth/services/auth.http.service';
import { AuthUtil } from '@modules/auth/utils/auth.util';
import { UsersUtil } from '@modules/users/utils/users.util';

describe('AuthHttpService', () => {
    const authDomain = {
        register: vi.fn(),
        login: vi.fn(),
        refresh: vi.fn(),
        logout: vi.fn(),
    };
    const config = {
        apiOrigin: 'https://api.example.com',
        accessTtl: 900,
        refreshTtl: 2592000,
    };
    const service = new AuthHttpService(
        { getOrThrow: () => config } as unknown as ConfigService,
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
});
