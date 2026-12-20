import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('default throttler policy (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const server = () => app.getHttpServer();
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Throttle',
                client: 'mobile',
            });
        expect(response.status).toBe(201);

        return `Bearer ${response.body.data.tokens.accessToken as string}`;
    };
    const me = (auth: string) =>
        request(server()).get('/v1/me').set('Authorization', auth);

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

    it('answers the 201st request in a minute with 429, Retry-After and the envelope; another user behind the same IP is not limited', async () => {
        const first = await signUp();
        const second = await signUp();
        const statuses: number[] = [];
        for (let i = 0; i < 200; i += 1) {
            statuses.push((await me(first)).status);
        }
        expect(statuses).not.toContain(429);

        const limited = await me(first);
        expect(limited.status).toBe(429);
        expect(Number(limited.headers['retry-after'])).toBeGreaterThan(0);
        expect(limited.body).toMatchObject({
            statusCode: 50004,
            statusCodeKey: 'tooManyRequests',
            module: 'app',
            metadata: { retryAfterSeconds: expect.any(Number) },
        });
        expect(limited.body.metadata.retryAfterSeconds).toBeGreaterThan(0);

        expect((await me(second)).status).toBe(200);
    }, 60_000);
});
