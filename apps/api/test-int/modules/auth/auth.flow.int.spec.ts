import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

const password = 'correct-horse-battery';

describe('Auth flow (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const email = (): string => `${randomUUID()}@example.com`;
    const server = () => app.getHttpServer();
    const register = (address: string, client: 'web' | 'mobile') =>
        request(server())
            .post('/v1/auth/register')
            .send({ email: address, password, displayName: 'Ali', client });
    const cookiesOf = (response: request.Response): string[] =>
        (response.headers['set-cookie'] as unknown as string[]) ?? [];

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = readDatabaseUrl();
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';
        const { AppModule } = await import('@app/app.module');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();
    }, 60_000);

    afterAll(async () => {
        await app?.close();
    });

    it('mobile: register, login, refresh, reuse revokes the family, logout', async () => {
        const address = email();
        const registered = await register(address, 'mobile');
        expect(registered.status).toBe(201);
        expect(registered.body.data.user.email).toBe(address);
        expect(registered.body.data.user.emailVerified).toBe(false);
        expect(JSON.stringify(registered.body)).not.toContain('passwordHash');
        expect(cookiesOf(registered)).toEqual([]);

        const login = await request(server())
            .post('/v1/auth/login')
            .send({ email: address.toUpperCase(), password, client: 'mobile' });
        expect(login.status).toBe(200);
        const first: string = login.body.data.tokens.refreshToken;

        const rotated = await request(server())
            .post('/v1/auth/refresh')
            .send({ client: 'mobile', refreshToken: first });
        expect(rotated.status).toBe(200);
        const second: string = rotated.body.data.tokens.refreshToken;
        expect(second).not.toBe(first);

        const reuse = await request(server())
            .post('/v1/auth/refresh')
            .send({ client: 'mobile', refreshToken: first });
        expect(reuse.status).toBe(401);
        expect(reuse.body).toMatchObject({
            module: 'auth',
            statusCodeKey: 'refreshReused',
        });

        const newest = await request(server())
            .post('/v1/auth/refresh')
            .send({ client: 'mobile', refreshToken: second });
        expect(newest.status).toBe(401);
        expect(newest.body.statusCodeKey).toBe('refreshReused');

        const out = await request(server()).post('/v1/auth/logout').send({
            client: 'mobile',
            refreshToken: login.body.data.tokens.refreshToken,
        });
        expect(out.status).toBe(204);
    });

    it('web: sets the three cookies with the documented flags and returns no tokens', async () => {
        const address = email();
        await register(address, 'web');
        const login = await request(server())
            .post('/v1/auth/login')
            .send({ email: address, password, client: 'web' });

        expect(login.status).toBe(200);
        expect(login.body.data.tokens).toBeNull();
        const cookies = cookiesOf(login);
        const at = cookies.find(c => c.startsWith('tis3a_at='));
        const rt = cookies.find(c => c.startsWith('tis3a_rt='));
        const csrf = cookies.find(c => c.startsWith('tis3a_csrf='));
        expect(at).toMatch(/Path=\/;/);
        expect(at).toMatch(/Max-Age=900/);
        expect(at).toMatch(/HttpOnly/);
        expect(at).toMatch(/SameSite=Lax/);
        expect(rt).toMatch(/Path=\/v1\/auth;/);
        expect(rt).toMatch(/Max-Age=2592000/);
        expect(rt).toMatch(/HttpOnly/);
        expect(csrf).not.toMatch(/HttpOnly/);
        expect(csrf).toMatch(/SameSite=Lax/);
        expect(cookies.some(c => /;\s*Secure/i.test(c))).toBe(false);
    });

    it('web: refresh needs the CSRF header, rotates, and logout clears the cookies', async () => {
        const address = email();
        await register(address, 'web');
        const login = await request(server())
            .post('/v1/auth/login')
            .send({ email: address, password, client: 'web' });
        const jar = cookiesOf(login).map(c => c.split(';')[0] as string);
        const csrf = jar.find(c => c.startsWith('tis3a_csrf='))?.split('=')[1];

        const refused = await request(server())
            .post('/v1/auth/refresh')
            .set('Cookie', jar)
            .send({ client: 'web' });
        expect(refused.status).toBe(403);

        const refreshed = await request(server())
            .post('/v1/auth/refresh')
            .set('Cookie', jar)
            .set('x-csrf-token', csrf as string)
            .send({ client: 'web' });
        expect(refreshed.status).toBe(200);
        expect(refreshed.body.data.tokens).toBeNull();
        expect(cookiesOf(refreshed).some(c => c.startsWith('tis3a_rt='))).toBe(
            true,
        );

        const out = await request(server())
            .post('/v1/auth/logout')
            .set('Cookie', jar)
            .set('x-csrf-token', csrf as string)
            .send({ client: 'web' });
        expect(out.status).toBe(204);
        expect(
            cookiesOf(out).filter(c => /Expires=Thu, 01 Jan 1970/.test(c)),
        ).toHaveLength(3);
    });

    it('refuses wrong credentials alike, a taken email, and invalid input', async () => {
        const address = email();
        await register(address, 'mobile');

        const wrong = await request(server()).post('/v1/auth/login').send({
            email: address,
            password: 'not-the-password',
            client: 'mobile',
        });
        const unknown = await request(server())
            .post('/v1/auth/login')
            .send({ email: email(), password, client: 'mobile' });
        expect(wrong.status).toBe(401);
        expect(unknown.status).toBe(401);
        expect(wrong.body).toEqual(unknown.body);
        expect(wrong.body.statusCodeKey).toBe('invalidCredentials');

        const taken = await register(address.toUpperCase(), 'mobile');
        expect(taken.status).toBe(409);
        expect(taken.body).toMatchObject({
            module: 'users',
            statusCodeKey: 'emailTaken',
        });

        const short = await request(server()).post('/v1/auth/register').send({
            email: email(),
            password: 'short',
            displayName: 'A',
            client: 'web',
        });
        expect(short.status).toBe(422);
        expect(short.body).toMatchObject({
            module: 'request',
            statusCodeKey: 'validation',
        });
    });

    it('locks an email after 10 failures, even for the right password', async () => {
        const address = email();
        await register(address, 'mobile');
        for (let i = 0; i < 10; i += 1) {
            const failed = await request(server()).post('/v1/auth/login').send({
                email: address,
                password: 'not-the-password',
                client: 'mobile',
            });
            expect(failed.status).toBe(401);
        }

        const locked = await request(server())
            .post('/v1/auth/login')
            .send({ email: address, password, client: 'mobile' });
        expect(locked.status).toBe(429);
        expect(locked.body.statusCodeKey).toBe('tooManyAttempts');
        expect(locked.body.metadata.retryAfterSeconds).toBeGreaterThan(0);
    });

    it("never lets a refresh token of one user touch another user's session", async () => {
        const a = await register(email(), 'mobile');
        const b = await register(email(), 'mobile');
        await request(server()).post('/v1/auth/logout').send({
            client: 'mobile',
            refreshToken: a.body.data.tokens.refreshToken,
        });

        const still = await request(server()).post('/v1/auth/refresh').send({
            client: 'mobile',
            refreshToken: b.body.data.tokens.refreshToken,
        });
        expect(still.status).toBe(200);
        expect(still.body.data.user.id).toBe(b.body.data.user.id);
    });

    it('limits the auth routes to 30 requests per minute per IP', async () => {
        const statuses: number[] = [];
        for (let i = 0; i < 40; i += 1) {
            statuses.push(
                (await request(server()).post('/v1/auth/refresh').send({}))
                    .status,
            );
        }

        expect(statuses.filter(s => s === 429).length).toBeGreaterThan(0);
    });
});
