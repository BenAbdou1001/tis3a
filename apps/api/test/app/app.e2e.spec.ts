import type { INestApplication } from '@nestjs/common';
import { VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { ApiErrorBody } from '@tis3a/contracts';
import { setupSwagger } from '@configs/swagger.config';

describe('App (boot, no database connection)', () => {
    let app: INestApplication;

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = 'postgres://test:test@127.0.0.1:5999/test';
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';
        delete process.env.GOOGLE_WEB_CLIENT_ID;

        const { AppModule } = await import('@app/app.module');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        setupSwagger(app, 'development');
        await app.init();
    });

    afterAll(async () => {
        await app.close();
    });

    it('maps an unknown route through the http filter', async () => {
        const response = await request(app.getHttpServer()).get('/nope');

        expect(response.status).toBe(404);
        expect(response.body.statusCodeKey).toBe('http');
    });

    it('returns an error body whose keys are those of ApiErrorBody', async () => {
        const response = await request(app.getHttpServer()).get('/nope');
        const body = response.body as ApiErrorBody;
        const keys: Record<keyof ApiErrorBody, true> = {
            statusCode: true,
            statusCodeKey: true,
            module: true,
            message: true,
            metadata: true,
            errors: true,
        };

        expect(Object.keys(body).every(key => key in keys)).toBe(true);
        expect(body).toMatchObject({
            statusCode: expect.any(Number),
            statusCodeKey: 'http',
            module: 'app',
            message: expect.any(String),
        });
    });

    it('answers /v1/healthz with 200 without a token', async () => {
        const response = await request(app.getHttpServer()).get('/v1/healthz');

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ status: 'ok' });
    });

    it('answers /v1/readyz with 503 within ~1 s when the database is unreachable', async () => {
        const start = Date.now();
        const response = await request(app.getHttpServer()).get('/v1/readyz');

        expect(Date.now() - start).toBeLessThan(1500);
        expect(response.status).toBe(503);
        expect(response.body).toMatchObject({
            module: 'health',
            statusCodeKey: 'notReady',
        });
    });

    it('never throttles the probes', async () => {
        const server = app.getHttpServer();
        const statuses = await Promise.all(
            Array.from({ length: 120 }, () =>
                request(server)
                    .get('/v1/healthz')
                    .then(response => response.status),
            ),
        );

        expect(statuses.every(status => status === 200)).toBe(true);
    });

    it('serves the OpenAPI document in development', async () => {
        await request(app.getHttpServer()).get('/openapi.json').expect(200);
    });
});
