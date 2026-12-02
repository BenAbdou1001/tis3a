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

    it('serves the OpenAPI document in development', async () => {
        await request(app.getHttpServer()).get('/openapi.json').expect(200);
    });
});
