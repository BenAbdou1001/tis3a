import type { ConfigService } from '@nestjs/config';
import { SignJWT } from 'jose';
import { TokenInvalidException } from '@common/token/exceptions/token.invalid.exception';
import { TokenService } from '@common/token/services/token.service';
import type { ClockService } from '@common/clock/services/clock.service';

const secret = 'test_jwt_secret_0123456789abcdef0123456789abcdef';
const key = new TextEncoder().encode(secret);

describe('TokenService', () => {
    let now = new Date('2026-12-02T10:00:00Z');
    const clock = { now: () => now } as unknown as ClockService;
    const config = {
        getOrThrow: () => ({
            jwtSecret: secret,
            accessTtl: 900,
            refreshTtl: 3600,
        }),
    } as unknown as ConfigService;
    const service = new TokenService(config, clock);

    beforeEach(() => {
        now = new Date('2026-12-02T10:00:00Z');
    });

    it('signs and verifies an access token', async () => {
        const token = await service.signAccessToken('u1');

        await expect(service.verifyAccessToken(token)).resolves.toBe('u1');
    });

    it('refuses an expired token', async () => {
        const token = await service.signAccessToken('u1');
        now = new Date('2026-12-02T10:15:01Z');

        await expect(service.verifyAccessToken(token)).rejects.toThrow(
            TokenInvalidException,
        );
    });

    it('refuses a token signed with another secret', async () => {
        const forged = await new SignJWT({})
            .setProtectedHeader({ alg: 'HS256' })
            .setSubject('u1')
            .setIssuer('tis3a-api')
            .setIssuedAt(1_780_000_000)
            .setExpirationTime(9_999_999_999)
            .sign(new TextEncoder().encode('x'.repeat(40)));

        await expect(service.verifyAccessToken(forged)).rejects.toThrow(
            TokenInvalidException,
        );
    });

    it('refuses a wrong issuer', async () => {
        const token = await new SignJWT({})
            .setProtectedHeader({ alg: 'HS256' })
            .setSubject('u1')
            .setIssuer('someone-else')
            .setIssuedAt(Math.floor(now.getTime() / 1000))
            .setExpirationTime(Math.floor(now.getTime() / 1000) + 900)
            .sign(key);

        await expect(service.verifyAccessToken(token)).rejects.toThrow(
            TokenInvalidException,
        );
    });

    it('refuses an unsigned (alg none) token and garbage', async () => {
        const none = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(
            JSON.stringify({ sub: 'u1', iss: 'tis3a-api', exp: 9_999_999_999 }),
        ).toString('base64url')}.`;

        await expect(service.verifyAccessToken(none)).rejects.toThrow(
            TokenInvalidException,
        );
        await expect(service.verifyAccessToken('nope')).rejects.toThrow(
            TokenInvalidException,
        );
    });

    it('mints distinct 32-byte refresh tokens stored as sha256', () => {
        const a = service.mintRefreshToken();
        const b = service.mintRefreshToken();

        expect(Buffer.from(a.token, 'base64url')).toHaveLength(32);
        expect(a.token).not.toBe(b.token);
        expect(a.hash).toBe(service.hashToken(a.token));
        expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
        expect(a.expiresAt.toISOString()).toBe('2026-12-02T11:00:00.000Z');
    });

    it('mints an opaque token with the given lifetime', () => {
        const a = service.mintToken(3600);

        expect(Buffer.from(a.token, 'base64url')).toHaveLength(32);
        expect(a.hash).toBe(service.hashToken(a.token));
        expect(a.expiresAt.toISOString()).toBe('2026-12-02T11:00:00.000Z');
        expect(service.mintToken(86400).expiresAt.toISOString()).toBe(
            '2026-12-03T10:00:00.000Z',
        );
    });
});
