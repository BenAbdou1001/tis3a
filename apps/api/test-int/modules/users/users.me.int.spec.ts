import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('GET /v1/me (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const server = () => app.getHttpServer();
    const signUp = async (displayName: string) => {
        const email = `${randomUUID()}@example.com`;
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email,
                password: 'correct-horse-battery',
                displayName,
                client: 'mobile',
            });
        expect(response.status).toBe(201);

        return {
            email,
            id: response.body.data.user.id as string,
            token: response.body.data.tokens.accessToken as string,
        };
    };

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

    it('answers 401 app.unauthorized without a token', async () => {
        const response = await request(server()).get('/v1/me');

        expect(response.status).toBe(401);
        expect(response.body).toMatchObject({
            module: 'app',
            statusCodeKey: 'unauthorized',
        });
    });

    it('answers each session with its own user only, without secrets', async () => {
        const first = await signUp('First');
        const second = await signUp('Second');

        const mine = await request(server())
            .get('/v1/me')
            .set('authorization', `Bearer ${first.token}`);
        const theirs = await request(server())
            .get('/v1/me')
            .set('authorization', `Bearer ${second.token}`);

        expect(mine.status).toBe(200);
        expect(mine.body.data).toMatchObject({
            id: first.id,
            email: first.email,
            displayName: 'First',
            onboarded: false,
            hasPassword: true,
            hasGoogle: false,
            settings: { lat: null, theme: 'system' },
        });
        expect(theirs.body.data.id).toBe(second.id);
        expect(theirs.body.data.email).toBe(second.email);
        expect(JSON.stringify(mine.body)).not.toMatch(/passwordHash|googleSub/);
    });

    const algiers = {
        lat: 36.7,
        lng: 3.0,
        timezone: 'Africa/Algiers',
        city: 'Algiers',
        countryCode: 'DZ',
    };
    const authed = (token: string) => ({ authorization: `Bearer ${token}` });

    it('PATCH changes name, locale and theme, only for the caller', async () => {
        const first = await signUp('First');
        const second = await signUp('Second');

        const changed = await request(server())
            .patch('/v1/me')
            .set(authed(first.token))
            .send({ displayName: '  Salma ', locale: 'ar', theme: 'dark' });
        const other = await request(server())
            .get('/v1/me')
            .set(authed(second.token));

        expect(changed.status).toBe(200);
        expect(changed.body.data).toMatchObject({
            displayName: 'Salma',
            locale: 'ar',
            settings: { theme: 'dark' },
        });
        expect(other.body.data).toMatchObject({
            displayName: 'Second',
            settings: { theme: 'system' },
        });
    });

    it('PATCH refuses invalid and unknown fields with request.validation', async () => {
        const { token } = await signUp('First');

        for (const body of [
            { displayName: '' },
            { displayName: 'a'.repeat(81) },
            { theme: 'neon' },
            { locale: 'not a tag' },
            { onboarded: true },
        ]) {
            const response = await request(server())
                .patch('/v1/me')
                .set(authed(token))
                .send(body);
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
    });

    it('PATCH and onboarding answer 401 without a token', async () => {
        expect((await request(server()).patch('/v1/me').send({})).status).toBe(
            401,
        );
        expect(
            (await request(server()).post('/v1/me/onboarding/complete')).status,
        ).toBe(401);
    });

    it('onboarding is refused without a location, then completes once it is set, with no plan', async () => {
        const { token } = await signUp('First');

        const refused = await request(server())
            .post('/v1/me/onboarding/complete')
            .set(authed(token));
        expect(refused.status).toBe(422);
        expect(refused.body).toMatchObject({
            module: 'users',
            statusCodeKey: 'settingsIncomplete',
        });

        const located = await request(server())
            .put('/v1/me/settings')
            .set(authed(token))
            .send({ location: algiers });
        expect(located.status).toBe(200);

        const done = await request(server())
            .post('/v1/me/onboarding/complete')
            .set(authed(token));
        expect(done.status).toBe(200);
        expect(done.body.data.onboarded).toBe(true);
        const again = await request(server())
            .post('/v1/me/onboarding/complete')
            .set(authed(token));
        expect(again.status).toBe(200);
        expect(again.body.data.onboarded).toBe(true);
    });

    describe('/v1/me/avatar and /v1/avatars/:key.jpg', () => {
        const jpeg = (byte: number) =>
            Buffer.from([0xff, 0xd8, 0xff, 0xe0, byte]);
        const upload = (token: string, image: string) =>
            request(server())
                .put('/v1/me/avatar')
                .set(authed(token))
                .send({ image });
        /** The path of the link: the test server has its own origin. */
        const open = (avatarUrl: string) =>
            request(server()).get(new URL(avatarUrl).pathname);

        it('answers 401 without a token', async () => {
            expect(
                (await request(server()).put('/v1/me/avatar').send({})).status,
            ).toBe(401);
            expect(
                (await request(server()).delete('/v1/me/avatar')).status,
            ).toBe(401);
        });

        it('serves the picture by its link, a new one replacing it, only for the caller', async () => {
            const { token } = await signUp('First');
            const second = await signUp('Second');

            const first = await upload(token, jpeg(1).toString('base64'));
            expect(first.status).toBe(200);
            const oldUrl = first.body.data.avatarUrl as string;
            const served = await open(oldUrl);
            expect(served.status).toBe(200);
            expect(served.headers['content-type']).toBe('image/jpeg');
            expect(served.headers['x-content-type-options']).toBe('nosniff');
            expect(served.body).toEqual(jpeg(1));

            const replaced = await upload(token, jpeg(2).toString('base64'));
            const newUrl = replaced.body.data.avatarUrl as string;
            expect(newUrl).not.toBe(oldUrl);
            expect((await open(newUrl)).body).toEqual(jpeg(2));
            expect((await open(oldUrl)).status).toBe(404);

            // Another user's removal never touches this picture.
            await request(server())
                .delete('/v1/me/avatar')
                .set(authed(second.token));
            expect((await open(newUrl)).status).toBe(200);
            const removed = await request(server())
                .delete('/v1/me/avatar')
                .set(authed(token));
            expect(removed.status).toBe(200);
            expect(removed.body.data.avatarUrl).toBeNull();
            expect((await open(newUrl)).status).toBe(404);
        });

        it('refuses what is not a JPEG, not base64 or too large, and stores nothing', async () => {
            const { token } = await signUp('First');

            const notJpeg = await upload(
                token,
                Buffer.from('<svg/>').toString('base64'),
            );
            expect(notJpeg.status).toBe(422);
            expect(notJpeg.body).toMatchObject({
                module: 'users',
                statusCodeKey: 'avatarInvalid',
            });
            for (const image of ['', 'not base64!', 'A'.repeat(90_004)]) {
                const invalid = await upload(token, image);
                expect(invalid.status).toBe(422);
                expect(invalid.body).toMatchObject({
                    module: 'request',
                    statusCodeKey: 'validation',
                });
            }
            const me = await request(server()).get('/v1/me').set(authed(token));
            expect(me.body.data.avatarUrl).toBeNull();
        });
    });

    describe('PUT /v1/me/settings', () => {
        const put = (token: string, body: object) =>
            request(server())
                .put('/v1/me/settings')
                .set(authed(token))
                .send(body);

        it('answers 401 without a token', async () => {
            expect(
                (await request(server()).put('/v1/me/settings').send({}))
                    .status,
            ).toBe(401);
        });

        it('stores the location (rounded) and asks clients to reload, only for the caller', async () => {
            const first = await signUp('First');
            const second = await signUp('Second');

            const response = await put(first.token, {
                location: { ...algiers, lat: 36.7538299, lng: 3.0588451 },
            });
            const other = await request(server())
                .get('/v1/me')
                .set(authed(second.token));

            expect(response.status).toBe(200);
            expect(response.body.data).toMatchObject({
                id: first.id,
                settings: {
                    lat: 36.75383,
                    lng: 3.05885,
                    city: 'Algiers',
                    countryCode: 'DZ',
                    timezone: 'Africa/Algiers',
                },
                refetch: ['today', 'days'],
            });
            expect(other.body.data.settings).toMatchObject({
                lat: null,
                timezone: null,
            });
        });

        it('changes the method, madhab and high-latitude rule and asks for a reload', async () => {
            const { token } = await signUp('First');

            const response = await put(token, {
                calcMethod: 'mwl',
                madhab: 'hanafi',
                highLatRule: 'twilight_angle',
            });

            expect(response.body.data.settings).toMatchObject({
                calcMethod: 'mwl',
                madhab: 'hanafi',
                highLatRule: 'twilight_angle',
            });
            expect(response.body.data.refetch).toEqual(['today', 'days']);
        });

        it('changes week start, target and theme without a reload, keeping the rest', async () => {
            const { token } = await signUp('First');
            await put(token, { calcMethod: 'mwl' });

            const response = await put(token, {
                weekStartDow: 5,
                weeklyTargetMinutes: 600,
                theme: 'dark',
            });

            expect(response.body.data.settings).toMatchObject({
                weekStartDow: 5,
                weeklyTargetMinutes: 600,
                theme: 'dark',
                calcMethod: 'mwl',
            });
            expect(response.body.data.refetch).toEqual([]);
        });

        it('refuses invalid input with request.validation and changes nothing', async () => {
            const { token } = await signUp('First');

            for (const body of [
                { location: { ...algiers, timezone: 'Mars/Base' } },
                { location: { lat: 1, lng: 1 } },
                { weekStartDow: 7 },
                { weeklyTargetMinutes: 50 },
                { weeklyTargetMinutes: 4230 },
                { weeklyTargetMinutes: 100 },
                { calcMethod: 'nope' },
                { onboarded: true },
            ]) {
                const response = await put(token, body);
                expect(response.status).toBe(422);
                expect(response.body).toMatchObject({
                    module: 'request',
                    statusCodeKey: 'validation',
                });
            }
            const me = await request(server()).get('/v1/me').set(authed(token));
            expect(me.body.data.settings).toMatchObject({
                lat: null,
                weekStartDow: 0,
                weeklyTargetMinutes: 1140,
            });
        });
    });
});
