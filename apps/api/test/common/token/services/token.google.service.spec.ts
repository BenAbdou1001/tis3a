import type { ConfigService } from '@nestjs/config';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import type { JWK, JWTVerifyGetKey } from 'jose';
import { TokenGoogleUnavailableException } from '@common/token/exceptions/token.google-unavailable.exception';
import { TokenInvalidException } from '@common/token/exceptions/token.invalid.exception';
import { TokenGoogleService } from '@common/token/services/token.google.service';

const config = {
    apiOrigin: 'http://localhost:4000',
    google: {
        webClientId: 'web-id',
        webClientSecret: 'web-secret',
        audiences: ['web-id', 'ios-id'],
    },
};
const configService = { getOrThrow: () => config } as unknown as ConfigService;

describe('TokenGoogleService', () => {
    let privateKey: CryptoKey;
    let jwks: JWTVerifyGetKey;
    let service: TokenGoogleService;

    const idToken = (
        claims: Record<string, unknown>,
        aud = 'web-id',
    ): Promise<string> =>
        new SignJWT({ email: 'a@b.co', email_verified: true, ...claims })
            .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
            .setSubject('g-1')
            .setIssuer('https://accounts.google.com')
            .setAudience(aud)
            .setIssuedAt()
            .setExpirationTime('5m')
            .sign(privateKey);

    beforeAll(async () => {
        const pair = await generateKeyPair('RS256');
        privateKey = pair.privateKey;
        const jwk: JWK = {
            ...(await exportJWK(pair.publicKey)),
            kid: 'k1',
            alg: 'RS256',
        };
        jwks = createLocalJWKSet({ keys: [jwk] });
        service = new TokenGoogleService(configService, jwks);
    });

    afterEach(() => vi.unstubAllGlobals());

    it('builds an S256 PKCE authorization URL', () => {
        const { verifier, challenge } = service.createPkcePair();
        const url = new URL(service.buildAuthorizationUrl('st', challenge));

        expect(url.origin + url.pathname).toBe(
            'https://accounts.google.com/o/oauth2/v2/auth',
        );
        expect(url.searchParams.get('code_challenge_method')).toBe('S256');
        expect(url.searchParams.get('code_challenge')).toBe(challenge);
        expect(url.searchParams.get('state')).toBe('st');
        expect(url.searchParams.get('scope')).toBe('openid email profile');
        expect(url.searchParams.get('prompt')).toBe('select_account');
        expect(url.searchParams.get('redirect_uri')).toBe(
            'http://localhost:4000/v1/auth/google/callback',
        );
        expect(verifier).not.toBe(challenge);
    });

    it('accepts an ID token for any configured audience', async () => {
        const profile = await service.verifyIdToken(
            await idToken({}, 'ios-id'),
        );

        expect(profile).toMatchObject({
            sub: 'g-1',
            email: 'a@b.co',
            emailVerified: true,
        });
    });

    it('refuses a foreign audience, a foreign issuer and a bad signature', async () => {
        await expect(
            service.verifyIdToken(await idToken({}, 'other')),
        ).rejects.toThrow(TokenInvalidException);
        const other = await generateKeyPair('RS256');
        const forged = await new SignJWT({ email: 'a@b.co' })
            .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
            .setSubject('g-1')
            .setIssuer('https://accounts.google.com')
            .setAudience('web-id')
            .setExpirationTime('5m')
            .sign(other.privateKey);
        await expect(service.verifyIdToken(forged)).rejects.toThrow(
            TokenInvalidException,
        );
    });

    it('maps a JWKS fetch failure to googleUnavailable', async () => {
        const broken = new TokenGoogleService(configService, (() => {
            throw new Error('network');
        }) as unknown as JWTVerifyGetKey);

        await expect(broken.verifyIdToken(await idToken({}))).rejects.toThrow(
            TokenGoogleUnavailableException,
        );
    });

    it('exchanges a code and sends the PKCE verifier', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValue(Response.json({ id_token: 'abc' }));
        vi.stubGlobal('fetch', fetchMock);

        await expect(service.exchangeCode('code', 'ver')).resolves.toBe('abc');
        const init = fetchMock.mock.calls[0][1] as {
            body: URLSearchParams;
            signal: AbortSignal;
        };
        expect(init.body.get('code_verifier')).toBe('ver');
        expect(init.signal).toBeInstanceOf(AbortSignal);
    });

    it('maps network failure and 5xx to unavailable, 4xx to invalid', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('timeout')));
        await expect(service.exchangeCode('c', 'v')).rejects.toThrow(
            TokenGoogleUnavailableException,
        );
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(new Response('', { status: 503 })),
        );
        await expect(service.exchangeCode('c', 'v')).rejects.toThrow(
            TokenGoogleUnavailableException,
        );
        vi.stubGlobal(
            'fetch',
            vi.fn().mockResolvedValue(new Response('{}', { status: 400 })),
        );
        await expect(service.exchangeCode('c', 'v')).rejects.toThrow(
            TokenInvalidException,
        );
    });

    it('is unavailable when Google is not configured', () => {
        const bare = new TokenGoogleService(
            {
                getOrThrow: () => ({ ...config, google: { audiences: [] } }),
            } as unknown as ConfigService,
            jwks,
        );

        expect(() => bare.buildAuthorizationUrl('s', 'c')).toThrow(
            TokenGoogleUnavailableException,
        );
    });
});
