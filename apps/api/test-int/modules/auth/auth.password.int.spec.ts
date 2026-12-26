import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import { EMAIL_SENDER_TOKEN } from '@common/email/interfaces/email.interface';
import type { IEmailSendOptions } from '@common/email/interfaces/email.interface';
import { readDatabaseUrl } from '@testint/support/database-url';

const password = 'correct-horse-battery';
const newPassword = 'a-brand-new-password';

describe('Password reset and email verification (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    let pool: Pool;
    const sent: IEmailSendOptions[] = [];
    const server = () => app.getHttpServer();
    const email = (): string => `${randomUUID()}@example.com`;
    const register = (address: string) =>
        request(server()).post('/v1/auth/register').send({
            email: address,
            password,
            displayName: 'Ali',
            client: 'mobile',
        });
    const login = (address: string, pass: string) =>
        request(server())
            .post('/v1/auth/login')
            .send({ email: address, password: pass, client: 'mobile' });
    const forgot = (address: string) =>
        request(server())
            .post('/v1/auth/password/forgot')
            .send({ email: address });
    const reset = (token: string, pass = newPassword, client = 'mobile') =>
        request(server())
            .post('/v1/auth/password/reset')
            .send({ token, password: pass, client });
    /** The token of the latest `page` email (reset-password or verify-email) to `address`, from its link. */
    const tokenFor = async (
        address: string,
        page: 'reset-password' | 'verify-email' = 'reset-password',
    ): Promise<string> => {
        const find = () =>
            sent
                .filter(
                    item =>
                        item.to === address &&
                        item.text?.includes(`/${page}?token=`),
                )
                .at(-1);
        await vi.waitFor(() => expect(find()).toBeDefined());
        const match = /token=([^\s"&]+)/.exec(find()?.text ?? '');

        return decodeURIComponent(match?.[1] as string);
    };

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = readDatabaseUrl();
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';
        const { AppModule } = await import('@app/app.module');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(EMAIL_SENDER_TOKEN)
            .useValue({
                send: (options: IEmailSendOptions) => {
                    sent.push(options);

                    return Promise.resolve({ success: true });
                },
            })
            .compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();
        pool = new Pool({ connectionString: readDatabaseUrl() });
    }, 60_000);

    afterAll(async () => {
        await pool?.end();
        await app?.close();
    });

    it('answers a known and an unknown email identically, and mails only the known one', async () => {
        const known = email();
        const unknown = email();
        await register(known);
        sent.length = 0;

        const a = await forgot(known);
        const b = await forgot(unknown);

        expect(a.status).toBe(202);
        expect(b.status).toBe(202);
        expect(a.body).toEqual(b.body);
        await tokenFor(known);
        expect(sent.some(mail => mail.to === unknown)).toBe(false);
        const mail = sent.find(item => item.to === known);
        expect(mail?.subject).toContain('كلمة المرور');
        expect(mail?.text).toContain('/reset-password?token=');
    });

    it('resets the password once: the old password and refresh tokens die, the user is signed in', async () => {
        const address = email();
        const registered = await register(address);
        const oldRefresh: string = registered.body.data.tokens.refreshToken;
        await forgot(address);
        const token = await tokenFor(address);

        const done = await reset(token);

        expect(done.status).toBe(200);
        expect(done.body.data.user.email).toBe(address);
        expect(done.body.data.tokens.accessToken).toEqual(expect.any(String));
        expect(JSON.stringify(done.body)).not.toContain('passwordHash');
        const old = await request(server())
            .post('/v1/auth/refresh')
            .send({ client: 'mobile', refreshToken: oldRefresh });
        expect(old.status).toBe(401);
        expect((await login(address, password)).status).toBe(401);
        expect((await login(address, newPassword)).status).toBe(200);
        const fresh = await request(server()).post('/v1/auth/refresh').send({
            client: 'mobile',
            refreshToken: done.body.data.tokens.refreshToken,
        });
        expect(fresh.status).toBe(200);
    });

    it('changes the password of a signed-in user: the other sessions end, this one goes on', async () => {
        const address = email();
        const registered = await register(address);
        const { accessToken, refreshToken } = registered.body.data.tokens;
        const change = (currentPassword: string) =>
            request(server())
                .put('/v1/me/password')
                .set('Authorization', `Bearer ${accessToken as string}`)
                .send({ currentPassword, newPassword, client: 'mobile' });

        const wrong = await change('not-my-password');
        expect(wrong.status).toBe(422);
        expect((await login(address, password)).status).toBe(200);

        const done = await change(password);

        expect(done.status).toBe(200);
        const refresh = (token: string) =>
            request(server())
                .post('/v1/auth/refresh')
                .send({ client: 'mobile', refreshToken: token });
        expect((await refresh(refreshToken as string)).status).toBe(401);
        expect((await login(address, password)).status).toBe(401);
        expect((await login(address, newPassword)).status).toBe(200);
        expect(
            (await refresh(done.body.data.tokens.refreshToken as string))
                .status,
        ).toBe(200);
    });

    it('refuses a password change without a session', async () => {
        const response = await request(server())
            .put('/v1/me/password')
            .send({ currentPassword: password, newPassword, client: 'mobile' });

        expect(response.status).toBe(401);
    });

    it('refuses a reset token used twice', async () => {
        const address = email();
        await register(address);
        await forgot(address);
        const token = await tokenFor(address);
        expect((await reset(token)).status).toBe(200);

        const again = await reset(token, 'yet-another-password');

        expect(again.status).toBe(401);
        expect(again.body).toMatchObject({
            module: 'auth',
            statusCodeKey: 'tokenInvalid',
        });
        expect((await login(address, newPassword)).status).toBe(200);
    });

    it('refuses a reset token after one hour', async () => {
        const address = email();
        await register(address);
        await forgot(address);
        const token = await tokenFor(address);
        await pool.query(
            `update auth_tokens set expires_at = now() - interval '1 second'
             where purpose = 'password_reset'
               and user_id = (select id from users where email = $1)`,
            [address],
        );

        const late = await reset(token);

        expect(late.status).toBe(401);
        expect(late.body.statusCodeKey).toBe('tokenInvalid');
        expect((await login(address, password)).status).toBe(200);
    });

    it('lets only the newest reset link work', async () => {
        const address = email();
        await register(address);
        await forgot(address);
        const first = await tokenFor(address);
        sent.length = 0;
        await forgot(address);
        const second = await tokenFor(address);

        expect(second).not.toBe(first);
        expect((await reset(first)).status).toBe(401);
        expect((await reset(second)).status).toBe(200);
    });

    it('refuses a token of the wrong purpose and an unknown token', async () => {
        const address = email();
        await register(address);
        const verification = await tokenFor(address, 'verify-email');

        expect((await reset(verification)).status).toBe(401);
        expect((await reset('not-a-token')).status).toBe(401);
        const verify = await request(server())
            .post('/v1/auth/email/verify')
            .send({ token: 'not-a-token' });
        expect(verify.status).toBe(401);
        expect(verify.body.statusCodeKey).toBe('tokenInvalid');
    });

    it('verifies the email from the register link, once', async () => {
        const address = email();
        await register(address);
        const token = await tokenFor(address, 'verify-email');
        const before = await login(address, password);
        expect(before.body.data.user.emailVerified).toBe(false);

        const ok = await request(server())
            .post('/v1/auth/email/verify')
            .send({ token });

        expect(ok.status).toBe(204);
        const after = await login(address, password);
        expect(after.body.data.user.emailVerified).toBe(true);
        const again = await request(server())
            .post('/v1/auth/email/verify')
            .send({ token });
        expect(again.status).toBe(401);
    });

    it('refuses an expired verification link', async () => {
        const address = email();
        await register(address);
        const token = await tokenFor(address, 'verify-email');
        await pool.query(
            `update auth_tokens set expires_at = now() - interval '1 second'
             where user_id = (select id from users where email = $1)`,
            [address],
        );

        const late = await request(server())
            .post('/v1/auth/email/verify')
            .send({ token });

        expect(late.status).toBe(401);
    });

    it("a reset changes only its own user: another user's password and sessions stay", async () => {
        const mine = email();
        const theirs = email();
        await register(mine);
        const other = await register(theirs);
        await forgot(mine);
        await reset(await tokenFor(mine));

        expect((await login(theirs, password)).status).toBe(200);
        const refreshed = await request(server())
            .post('/v1/auth/refresh')
            .send({
                client: 'mobile',
                refreshToken: other.body.data.tokens.refreshToken,
            });
        expect(refreshed.status).toBe(200);
    });

    it('web: reset signs in with cookies and no tokens in the body', async () => {
        const address = email();
        await register(address);
        await forgot(address);
        const token = await tokenFor(address);

        const done = await reset(token, newPassword, 'web');

        expect(done.status).toBe(200);
        expect(done.body.data.tokens).toBeNull();
        const cookies = (done.headers['set-cookie'] as unknown as string[]).map(
            cookie => cookie.split('=')[0],
        );
        expect(cookies).toEqual(['tis3a_at', 'tis3a_rt', 'tis3a_csrf']);
    });

    it('refuses invalid input with the validation error', async () => {
        const badEmail = await forgot('not-an-email');
        const shortPassword = await reset('token', 'short');
        const noClient = await request(server())
            .post('/v1/auth/password/reset')
            .send({ token: 'x', password: newPassword });

        for (const response of [badEmail, shortPassword, noClient]) {
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
    });

    it('limits forgot-password to 5 per email per hour', async () => {
        const address = email();
        for (let i = 0; i < 5; i += 1) {
            expect((await forgot(address)).status).toBe(202);
        }

        const sixth = await forgot(address);

        expect(sixth.status).toBe(429);
        expect(sixth.body.statusCodeKey).toBe('tooManyAttempts');
        expect(sixth.body.metadata.retryAfterSeconds).toBeGreaterThan(0);
        expect((await forgot(email())).status).toBe(202);
    });

    // last: it spends this IP's forgot-password budget for the minute
    it('limits forgot-password to 30 per minute per IP, across emails', async () => {
        const statuses: number[] = [];
        for (let i = 0; i < 35; i += 1) {
            statuses.push((await forgot(email())).status);
        }

        expect(statuses.filter(s => s === 429).length).toBeGreaterThan(0);
        expect(statuses.filter(s => s === 202).length).toBeLessThanOrEqual(30);
    });
});
