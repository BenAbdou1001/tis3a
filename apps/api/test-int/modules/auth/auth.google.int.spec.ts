import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { Pool } from 'pg';
import request from 'supertest';
import { TokenGoogleJwksToken } from '@common/token/constants/token.constant';
import { readDatabaseUrl } from '@testint/support/database-url';

const webClientId = 'web-client.apps.googleusercontent.com';
const iosClientId = 'ios-client.apps.googleusercontent.com';
const password = 'correct-horse-battery';

describe('Google sign-in (HTTP + PostgreSQL, stubbed Google)', () => {
    let app: INestApplication;
    let privateKey: CryptoKey;
    const server = () => app.getHttpServer();
    const fetchStub = vi.fn();

    const idToken = (
        claims: Record<string, unknown>,
        audience = webClientId,
    ): Promise<string> =>
        new SignJWT({ email_verified: true, name: 'Ghada', ...claims })
            .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
            .setIssuer('https://accounts.google.com')
            .setAudience(audience)
            .setIssuedAt()
            .setExpirationTime('5m')
            .sign(privateKey);
    const cookiesOf = (response: request.Response): string[] =>
        (response.headers['set-cookie'] as unknown as string[]) ?? [];
    const newGoogleUser = async (audience = webClientId) => {
        const sub = `g-${randomUUID()}`;
        const email = `${randomUUID()}@example.com`;

        return { sub, email, token: await idToken({ sub, email }, audience) };
    };
    const startRedirect = async () => {
        const started = await request(server()).get('/v1/auth/google');
        const location = new URL(started.headers.location as string);
        const oauth = cookiesOf(started)
            .find(c => c.startsWith('tis3a_oauth='))
            ?.split(';')[0] as string;

        return { started, location, oauth };
    };

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = readDatabaseUrl();
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';
        process.env.GOOGLE_WEB_CLIENT_ID = webClientId;
        process.env.GOOGLE_WEB_CLIENT_SECRET = 'web-secret';
        process.env.GOOGLE_IOS_CLIENT_ID = iosClientId;
        process.env.WEB_ORIGIN = 'http://localhost:3000';
        const pair = await generateKeyPair('RS256');
        privateKey = pair.privateKey;
        const jwks = createLocalJWKSet({
            keys: [
                {
                    ...(await exportJWK(pair.publicKey)),
                    kid: 'k1',
                    alg: 'RS256',
                },
            ],
        });
        const { AppModule } = await import('@app/app.module');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(TokenGoogleJwksToken)
            .useValue(jwks)
            .compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();
        vi.stubGlobal('fetch', fetchStub);
    }, 60_000);

    afterAll(async () => {
        vi.unstubAllGlobals();
        await app?.close();
    });

    beforeEach(() => fetchStub.mockReset());

    it('redirects to Google with state and an S256 challenge, and keeps state.verifier in a 10-minute cookie', async () => {
        const { started, location } = await startRedirect();

        expect(started.status).toBe(302);
        expect(location.origin + location.pathname).toBe(
            'https://accounts.google.com/o/oauth2/v2/auth',
        );
        expect(location.searchParams.get('client_id')).toBe(webClientId);
        expect(location.searchParams.get('scope')).toBe('openid email profile');
        expect(location.searchParams.get('prompt')).toBe('select_account');
        expect(location.searchParams.get('code_challenge_method')).toBe('S256');
        expect(location.searchParams.get('redirect_uri')).toBe(
            'http://localhost:4000/v1/auth/google/callback',
        );
        const cookie = cookiesOf(started).find(c =>
            c.startsWith('tis3a_oauth='),
        );
        expect(cookie).toMatch(/Path=\/v1\/auth\/google;/);
        expect(cookie).toMatch(/Max-Age=600/);
        expect(cookie).toMatch(/HttpOnly/);
        expect(cookie).toMatch(/SameSite=Lax/);
        expect(cookie).toContain(
            `tis3a_oauth=${location.searchParams.get('state')}.`,
        );
    });

    it('callback: new user lands on /onboarding with cookies, and has Google but no password', async () => {
        const { location, oauth } = await startRedirect();
        const google = await newGoogleUser();
        fetchStub.mockResolvedValue(
            new Response(JSON.stringify({ id_token: google.token }), {
                status: 200,
            }),
        );

        const done = await request(server())
            .get('/v1/auth/google/callback')
            .query({
                code: 'the-code',
                state: location.searchParams.get('state'),
            })
            .set('Cookie', oauth);

        expect(done.status).toBe(302);
        expect(done.headers.location).toBe('http://localhost:3000/onboarding');
        const cookies = cookiesOf(done);
        expect(cookies.some(c => c.startsWith('tis3a_at='))).toBe(true);
        expect(cookies.some(c => c.startsWith('tis3a_rt='))).toBe(true);
        expect(
            cookies.some(c =>
                /^tis3a_oauth=;.*Expires=Thu, 01 Jan 1970/.test(c),
            ),
        ).toBe(true);
        const body = new URLSearchParams(fetchStub.mock.calls[0]?.[1].body);
        expect(body.get('code')).toBe('the-code');
        expect(body.get('code_verifier')).toBe(oauth.split('.')[1]);

        const refresh = cookies
            .find(c => c.startsWith('tis3a_rt='))
            ?.split(';')[0] as string;
        const csrf = cookies
            .find(c => c.startsWith('tis3a_csrf='))
            ?.split(';')[0] as string;
        const session = await request(server())
            .post('/v1/auth/refresh')
            .set('Cookie', [refresh, csrf])
            .set('x-csrf-token', csrf.split('=')[1] as string)
            .send({ client: 'web' });
        expect(session.status).toBe(200);
        expect(session.body.data.user).toMatchObject({
            email: google.email,
            hasGoogle: true,
            hasPassword: false,
            emailVerified: true,
            onboarded: false,
        });
    });

    it('callback: a state that does not match goes to the login page and Google is never called', async () => {
        const { oauth } = await startRedirect();

        const done = await request(server())
            .get('/v1/auth/google/callback')
            .query({ code: 'the-code', state: 'forged' })
            .set('Cookie', oauth);

        expect(done.status).toBe(302);
        expect(done.headers.location).toBe(
            'http://localhost:3000/login?error=google',
        );
        expect(fetchStub).not.toHaveBeenCalled();
        expect(cookiesOf(done).some(c => c.startsWith('tis3a_at='))).toBe(
            false,
        );
        expect(cookiesOf(done).some(c => c.startsWith('tis3a_oauth=;'))).toBe(
            true,
        );
    });

    it.each([
        ['no cookie', '/v1/auth/google/callback?code=c&state=s', false],
        [
            'an error from Google',
            '/v1/auth/google/callback?error=access_denied&state=s',
            true,
        ],
        ['no query at all', '/v1/auth/google/callback', true],
    ])(
        'callback: %s redirects to the login page, never JSON',
        async (_name, url, withCookie) => {
            const { oauth } = await startRedirect();
            const call = request(server()).get(url);
            const done = await (withCookie ? call.set('Cookie', oauth) : call);

            expect(done.status).toBe(302);
            expect(done.headers.location).toBe(
                'http://localhost:3000/login?error=google',
            );
            expect(fetchStub).not.toHaveBeenCalled();
        },
    );

    it('callback: Google refusing the code or being down goes to the login page', async () => {
        const { location, oauth } = await startRedirect();
        const state = location.searchParams.get('state');
        for (const status of [400, 503]) {
            fetchStub.mockResolvedValue(new Response('{}', { status }));
            const done = await request(server())
                .get('/v1/auth/google/callback')
                .query({ code: 'c', state })
                .set('Cookie', oauth);

            expect(done.headers.location).toBe(
                'http://localhost:3000/login?error=google',
            );
        }
    });

    it('callback: an unverified Google email never signs in', async () => {
        const { location, oauth } = await startRedirect();
        const sub = `g-${randomUUID()}`;
        fetchStub.mockResolvedValue(
            new Response(
                JSON.stringify({
                    id_token: await idToken({
                        sub,
                        email: `${randomUUID()}@example.com`,
                        email_verified: false,
                    }),
                }),
                { status: 200 },
            ),
        );

        const done = await request(server())
            .get('/v1/auth/google/callback')
            .query({ code: 'c', state: location.searchParams.get('state') })
            .set('Cookie', oauth);

        expect(done.headers.location).toBe(
            'http://localhost:3000/login?error=google',
        );
    });

    it('mobile: signs in a new user with an ID token for any configured client id', async () => {
        const web = await newGoogleUser(webClientId);
        const ios = await newGoogleUser(iosClientId);

        const first = await request(server())
            .post('/v1/auth/google/token')
            .send({ idToken: web.token });
        const second = await request(server())
            .post('/v1/auth/google/token')
            .send({ idToken: ios.token });

        expect(first.status).toBe(200);
        expect(first.body.data.user).toMatchObject({
            email: web.email,
            hasGoogle: true,
            hasPassword: false,
        });
        expect(first.body.data.tokens.accessToken).toBeTruthy();
        expect(cookiesOf(first)).toEqual([]);
        expect(second.status).toBe(200);
    });

    it('mobile: the same Google account signs in as the same user, another account as another user (isolation)', async () => {
        const a = await newGoogleUser();
        const b = await newGoogleUser();
        const send = (token: string) =>
            request(server())
                .post('/v1/auth/google/token')
                .send({ idToken: token });

        const a1 = await send(a.token);
        const a2 = await send(a.token);
        const b1 = await send(b.token);

        expect(a2.body.data.user.id).toBe(a1.body.data.user.id);
        expect(b1.body.data.user.id).not.toBe(a1.body.data.user.id);
        expect(b1.body.data.user.email).toBe(b.email);
    });

    it('mobile: refuses to link Google to a password account whose email is unverified', async () => {
        const sub = `g-${randomUUID()}`;
        const email = `${randomUUID()}@example.com`;
        const registered = await request(server())
            .post('/v1/auth/register')
            .send({ email, password, displayName: 'Ali', client: 'mobile' });
        const verified = await request(server())
            .post('/v1/auth/google/token')
            .send({
                idToken: await idToken({ sub, email }),
            });

        expect(verified.status).toBe(409);
        expect(verified.body).toMatchObject({
            module: 'users',
            statusCodeKey: 'emailUnverified',
        });
        expect(registered.status).toBe(201);
    });

    it('mobile: links a verified Google email to the existing password account, keeping its password', async () => {
        const sub = `g-${randomUUID()}`;
        const email = `${randomUUID()}@example.com`;
        const registered = await request(server())
            .post('/v1/auth/register')
            .send({ email, password, displayName: 'Ali', client: 'mobile' });
        const pool = new Pool({ connectionString: readDatabaseUrl() });
        try {
            await pool.query(
                'update users set email_verified_at = now() where email = $1',
                [email],
            );
        } finally {
            await pool.end();
        }

        const linked = await request(server())
            .post('/v1/auth/google/token')
            .send({ idToken: await idToken({ sub, email }) });

        expect(linked.status).toBe(200);
        expect(linked.body.data.user).toMatchObject({
            id: registered.body.data.user.id,
            hasGoogle: true,
            hasPassword: true,
        });
        const login = await request(server())
            .post('/v1/auth/login')
            .send({ email, password, client: 'mobile' });
        expect(login.status).toBe(200);
    });

    it('mobile: refuses an ID token for an unlisted audience, a forged one and a missing one', async () => {
        const stranger = await newGoogleUser(
            'someone-else.apps.googleusercontent.com',
        );
        const send = (body: object) =>
            request(server()).post('/v1/auth/google/token').send(body);

        const unlisted = await send({ idToken: stranger.token });
        expect(unlisted.status).toBe(401);
        expect(unlisted.body).toMatchObject({
            module: 'token',
            statusCodeKey: 'invalid',
        });
        expect((await send({ idToken: 'a.b.c' })).status).toBe(401);
        const missing = await send({});
        expect(missing.status).toBe(422);
        expect(missing.body).toMatchObject({
            module: 'request',
            statusCodeKey: 'validation',
        });
    });

    it('mobile: an unverified Google email is refused', async () => {
        const token = await idToken({
            sub: `g-${randomUUID()}`,
            email: `${randomUUID()}@example.com`,
            email_verified: false,
        });

        const refused = await request(server())
            .post('/v1/auth/google/token')
            .send({ idToken: token });

        expect(refused.status).toBeGreaterThanOrEqual(400);
        expect(refused.body).toMatchObject({
            module: 'users',
            statusCodeKey: 'googleEmailUnverified',
        });
    });
});
