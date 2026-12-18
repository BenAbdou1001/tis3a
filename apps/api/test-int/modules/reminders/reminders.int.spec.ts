import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/reminders (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const send = vi.fn();
    const server = () => app.getHttpServer();
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Reminders',
                client: 'mobile',
            });
        expect(response.status).toBe(201);

        return `Bearer ${response.body.data.tokens.accessToken as string}`;
    };
    const readSettings = (auth: string) =>
        request(server())
            .get('/v1/reminders/settings')
            .set('Authorization', auth);
    const putSettings = (auth: string, body: unknown) =>
        request(server())
            .put('/v1/reminders/settings')
            .set('Authorization', auth)
            .send(body as object);
    const subscribe = (auth: string, body: unknown) =>
        request(server())
            .post('/v1/reminders/subscriptions')
            .set('Authorization', auth)
            .send(body as object);
    const unsubscribe = (auth: string, endpoint: string) =>
        request(server())
            .delete('/v1/reminders/subscriptions')
            .set('Authorization', auth)
            .send({ endpoint });
    const web = (
        endpoint = `https://fcm.googleapis.com/fcm/send/${randomUUID()}`,
    ) => ({
        kind: 'webpush',
        endpoint,
        keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
    });
    let database: import('@common/database/services/database.service').DatabaseService;
    let remindersDomain: import('@modules/reminders/domains/reminders.domain').RemindersDomain;
    const countRows = async (endpoint: string) => {
        const { pushSubscriptionsTable } =
            await import('@modules/reminders/tables/reminders.push-subscriptions.table');
        const { eq } = await import('drizzle-orm');
        const rows = await database.client
            .select()
            .from(pushSubscriptionsTable)
            .where(eq(pushSubscriptionsTable.endpoint, endpoint));

        return rows;
    };

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = readDatabaseUrl();
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';
        const { AppModule } = await import('@app/app.module');
        const { PushService } =
            await import('@common/push/services/push.service');
        const { DatabaseService } =
            await import('@common/database/services/database.service');
        const { RemindersDomain } =
            await import('@modules/reminders/domains/reminders.domain');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(PushService)
            .useValue({ send, getPublicKey: () => 'test-public-key' })
            .compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();
        database = app.get(DatabaseService, { strict: false });
        remindersDomain = app.get(RemindersDomain, { strict: false });
    }, 60_000);

    afterAll(async () => {
        await app?.close();
    });

    beforeEach(() => {
        send.mockReset();
    });

    it('answers 401 without a token', async () => {
        for (const response of [
            await request(server()).get('/v1/reminders/settings'),
            await request(server()).put('/v1/reminders/settings').send({}),
            await request(server())
                .post('/v1/reminders/subscriptions')
                .send({}),
            await request(server())
                .delete('/v1/reminders/subscriptions')
                .send({}),
            await request(server()).get('/v1/reminders/vapid-key'),
        ]) {
            expect(response.status).toBe(401);
        }
    });

    it('gives a first read the defaults: off, five prayers on, lead 15', async () => {
        const response = await readSettings(await signUp());

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual({
            enabled: false,
            prayers: {
                fajr: true,
                dhuhr: true,
                asr: true,
                maghrib: true,
                isha: true,
            },
            leadMinutes: 15,
            mutedUntil: null,
        });
    });

    it('saves a partial change on the first write and keeps the rest', async () => {
        const auth = await signUp();

        const saved = await putSettings(auth, {
            enabled: true,
            prayers: { fajr: false },
            leadMinutes: 0,
        });

        expect(saved.status).toBe(200);
        expect(saved.body.data).toEqual({
            enabled: true,
            prayers: {
                fajr: false,
                dhuhr: true,
                asr: true,
                maghrib: true,
                isha: true,
            },
            leadMinutes: 0,
            mutedUntil: null,
        });
        expect((await putSettings(auth, {})).body.data).toEqual(
            saved.body.data,
        );
        expect((await readSettings(auth)).body.data).toEqual(saved.body.data);
    });

    it('answers 422 request.validation for lead 20 and an unknown prayer', async () => {
        const auth = await signUp();

        for (const body of [{ leadMinutes: 20 }, { prayers: { duha: true } }]) {
            const response = await putSettings(auth, body);

            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
        expect((await readSettings(auth)).body.data.leadMinutes).toBe(15);
    });

    it("never shows or changes another user's settings", async () => {
        const first = await signUp();
        const second = await signUp();
        await putSettings(first, { enabled: true, leadMinutes: 30 });

        const other = await readSettings(second);

        expect(other.body.data).toMatchObject({
            enabled: false,
            leadMinutes: 15,
        });
        expect((await readSettings(first)).body.data).toMatchObject({
            enabled: true,
            leadMinutes: 30,
        });
    });

    it('serves the VAPID public key', async () => {
        const response = await request(server())
            .get('/v1/reminders/vapid-key')
            .set('Authorization', await signUp());

        expect(response.status).toBe(200);
        expect(response.body.data).toEqual({ publicKey: 'test-public-key' });
    });

    it('keeps one row when the same endpoint is registered twice', async () => {
        const auth = await signUp();
        const body = web();

        expect((await subscribe(auth, body)).status).toBe(204);
        expect((await subscribe(auth, body)).status).toBe(204);

        expect(await countRows(body.endpoint)).toHaveLength(1);
    });

    it('registers an Expo token and removes it', async () => {
        const auth = await signUp();
        const token = `ExponentPushToken[${randomUUID()}]`;

        expect((await subscribe(auth, { kind: 'expo', token })).status).toBe(
            204,
        );
        expect(await countRows(token)).toHaveLength(1);
        expect((await unsubscribe(auth, token)).status).toBe(204);
        expect(await countRows(token)).toHaveLength(0);
    });

    it('refuses a web push endpoint that is not https or not a known push service, and malformed bodies', async () => {
        const auth = await signUp();

        for (const endpoint of [
            'http://fcm.googleapis.com/fcm/send/a',
            'https://169.254.169.254/latest/meta-data',
        ]) {
            const refused = await subscribe(auth, web(endpoint));
            expect(refused.status).toBe(422);
            expect(refused.body).toMatchObject({
                module: 'reminders',
                statusCodeKey: 'subscriptionInvalid',
                statusCode: 51500,
            });
        }
        for (const body of [
            {
                kind: 'webpush',
                endpoint: 'https://fcm.googleapis.com/fcm/send/a',
            },
            { kind: 'expo', token: 'nope' },
            { kind: 'sms' },
        ]) {
            const response = await subscribe(auth, body);

            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
    });

    it("deletes nothing when user B deletes user A's endpoint", async () => {
        const a = await signUp();
        const b = await signUp();
        const body = web();
        await subscribe(a, body);

        expect((await unsubscribe(b, body.endpoint)).status).toBe(204);

        expect(await countRows(body.endpoint)).toHaveLength(1);
        expect((await unsubscribe(a, body.endpoint)).status).toBe(204);
        expect(await countRows(body.endpoint)).toHaveLength(0);
    });

    it("never moves another user's endpoint to the caller", async () => {
        const a = await signUp();
        const b = await signUp();
        const body = web();
        await subscribe(a, body);

        expect((await subscribe(b, body)).status).toBe(204);

        expect(await countRows(body.endpoint)).toHaveLength(1);
        await unsubscribe(b, body.endpoint);
        expect(await countRows(body.endpoint)).toHaveLength(1);
        await unsubscribe(a, body.endpoint);
        expect(await countRows(body.endpoint)).toHaveLength(0);
    });

    describe('sending to a user', () => {
        const userIdOf = async (auth: string) => {
            const me = await request(server())
                .get('/v1/me')
                .set('Authorization', auth);

            return me.body.data.id as string;
        };
        const payload = { title: 'Fajr', body: 'In 15 minutes' };

        it('deletes the subscription when the push service answers gone', async () => {
            const auth = await signUp();
            const body = web();
            await subscribe(auth, body);
            send.mockResolvedValue('gone');

            expect(
                await remindersDomain.notify(await userIdOf(auth), payload),
            ).toEqual([]);

            expect(await countRows(body.endpoint)).toHaveLength(0);
        });

        it('records delivery and keeps the subscription on ok', async () => {
            const auth = await signUp();
            const body = web();
            await subscribe(auth, body);
            send.mockResolvedValue('ok');

            expect(
                await remindersDomain.notify(await userIdOf(auth), payload),
            ).toEqual(['webpush']);

            const [row] = await countRows(body.endpoint);
            expect(row).toMatchObject({ failedCount: 0 });
            expect(row?.lastSuccessAt).toBeInstanceOf(Date);
        });

        it('deletes the subscription after five failures in a row, and a success resets the count', async () => {
            const auth = await signUp();
            const body = web();
            await subscribe(auth, body);
            const userId = await userIdOf(auth);
            send.mockResolvedValue('failed');

            for (let i = 0; i < 4; i += 1) {
                await remindersDomain.notify(userId, payload);
            }
            expect((await countRows(body.endpoint))[0]?.failedCount).toBe(4);

            send.mockResolvedValue('ok');
            await remindersDomain.notify(userId, payload);
            expect((await countRows(body.endpoint))[0]?.failedCount).toBe(0);

            send.mockResolvedValue('failed');
            for (let i = 0; i < 5; i += 1) {
                await remindersDomain.notify(userId, payload);
            }
            expect(await countRows(body.endpoint)).toHaveLength(0);
        });

        it("never sends to another user's devices", async () => {
            const a = await signUp();
            const b = await signUp();
            await subscribe(a, web());
            send.mockResolvedValue('ok');

            expect(
                await remindersDomain.notify(await userIdOf(b), payload),
            ).toEqual([]);
            expect(send).not.toHaveBeenCalled();
        });
    });
});
