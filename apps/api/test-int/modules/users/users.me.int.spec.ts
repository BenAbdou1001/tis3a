import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { UsersRepository } from '@modules/users/repositories/users.repository';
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

    it('onboarding is refused without a location, then completes once one is set', async () => {
        const { id, token } = await signUp('First');

        const refused = await request(server())
            .post('/v1/me/onboarding/complete')
            .set(authed(token));
        expect(refused.status).toBe(422);
        expect(refused.body).toMatchObject({
            module: 'users',
            statusCodeKey: 'settingsIncomplete',
        });

        // the settings endpoint is A1.8; until it exists the location is written through the repository
        await app.get(UsersRepository, { strict: false }).updateSettings(id, {
            lat: 36.7,
            lng: 3.0,
            timezone: 'Africa/Algiers',
            city: 'Algiers',
            countryCode: 'DZ',
        });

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
});
