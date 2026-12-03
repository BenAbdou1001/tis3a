import { Controller, Get, Module } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { createRequestLogMiddleware } from '@common/observability/middlewares/observability.request-log.middleware';

@Controller('items')
class ItemsController {
    @Get(':id')
    one(): { ok: true } {
        return { ok: true };
    }
}

@Controller('v1')
class ProbeController {
    @Get('healthz')
    live(): { status: 'ok' } {
        return { status: 'ok' };
    }
}

@Module({ controllers: [ItemsController, ProbeController] })
class ItemsModule {}

async function build(lines: string[]): Promise<NestExpressApplication> {
    const moduleRef = await Test.createTestingModule({
        imports: [ItemsModule],
    }).compile();
    const app = moduleRef.createNestApplication<NestExpressApplication>();
    app.use(createRequestLogMiddleware(line => lines.push(line)));
    await app.init();

    return app;
}

const settle = (): Promise<void> => new Promise(done => setTimeout(done, 20));

describe('createRequestLogMiddleware', () => {
    it('writes one JSON line with the route template, never the raw URL', async () => {
        const lines: string[] = [];
        const app = await build(lines);

        const response = await request(app.getHttpServer()).get(
            '/items/9f1c-secret-id?token=abc',
        );
        await settle();

        expect(lines).toHaveLength(1);
        const line = JSON.parse(lines[0]!) as Record<string, unknown>;
        expect(line).toMatchObject({
            method: 'GET',
            route: '/items/:id',
            status: 200,
            userIdHash: null,
            requestId: response.headers['x-request-id'],
        });
        expect(line.durationMs).toEqual(expect.any(Number));
        expect(lines[0]).not.toContain('secret-id');
        expect(lines[0]).not.toContain('token');
        await app.close();
    });

    it('does not log the health probes', async () => {
        const lines: string[] = [];
        const app = await build(lines);

        await request(app.getHttpServer()).get('/v1/healthz').expect(200);
        await settle();

        expect(lines).toHaveLength(0);
        await app.close();
    });

    it('keeps a valid incoming request id and replaces an invalid one', async () => {
        const lines: string[] = [];
        const app = await build(lines);

        const kept = await request(app.getHttpServer())
            .get('/items/1')
            .set('x-request-id', 'req-abcdef12');
        const replaced = await request(app.getHttpServer())
            .get('/items/1')
            .set('x-request-id', 'bad id with spaces');

        expect(kept.headers['x-request-id']).toBe('req-abcdef12');
        expect(replaced.headers['x-request-id']).not.toBe('bad id with spaces');
        await app.close();
    });

    it('logs unmatched routes without the raw URL', async () => {
        const lines: string[] = [];
        const app = await build(lines);

        await request(app.getHttpServer()).get('/nope/12345');
        await settle();

        expect(JSON.parse(lines[0]!)).toMatchObject({
            route: 'unmatched',
            status: 404,
        });
        expect(lines[0]).not.toContain('12345');
        await app.close();
    });

    it('hashes the user id instead of writing it', async () => {
        const lines: string[] = [];
        const moduleRef = await Test.createTestingModule({
            imports: [ItemsModule],
        }).compile();
        const app = moduleRef.createNestApplication<NestExpressApplication>();
        app.use(
            (
                req: { user?: { id: string } },
                _res: unknown,
                next: () => void,
            ) => {
                req.user = { id: 'user-42' };
                next();
            },
        );
        app.use(createRequestLogMiddleware(line => lines.push(line)));
        await app.init();

        await request(app.getHttpServer()).get('/items/1');
        await settle();

        const line = JSON.parse(lines[0]!) as { userIdHash: string };
        expect(line.userIdHash).toMatch(/^[0-9a-f]{16}$/);
        expect(lines[0]).not.toContain('user-42');
        await app.close();
    });
});
