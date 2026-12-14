import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BLOCKS } from '@tis3a/contracts';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/blocks/settings (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const server = () => app.getHttpServer();
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Blocks',
                client: 'mobile',
            });
        expect(response.status).toBe(201);

        return `Bearer ${response.body.data.tokens.accessToken as string}`;
    };
    const read = (auth: string) =>
        request(server()).get('/v1/blocks/settings').set('Authorization', auth);
    const save = (auth: string, blocks: unknown) =>
        request(server())
            .put('/v1/blocks/settings')
            .set('Authorization', auth)
            .send({ blocks });
    const allFocus = BLOCKS.map(block => ({ block, type: 'focus' }));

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

    it('answers 401 without a token', async () => {
        expect(
            (await request(server()).get('/v1/blocks/settings')).status,
        ).toBe(401);
    });

    it('gives a new user Rest on four blocks and Focus elsewhere, in day order', async () => {
        const response = await read(await signUp());

        expect(response.status).toBe(200);
        expect(
            response.body.data.map((row: { block: string }) => row.block),
        ).toEqual([...BLOCKS]);
        expect(
            response.body.data
                .filter((row: { type: string }) => row.type === 'rest')
                .map((row: { block: string }) => row.block),
        ).toEqual([
            'before_fajr',
            'before_asr',
            'before_maghrib',
            'after_isha',
        ]);
    });

    it('saves a layout on first write, without a prior read, and reads it back', async () => {
        const auth = await signUp();

        const saved = await save(auth, allFocus);

        expect(saved.status).toBe(200);
        expect(saved.body.data).toEqual(allFocus);
        expect((await read(auth)).body.data).toEqual(allFocus);
    });

    it('answers 422 invalidLayout for 9 entries and for a duplicate name', async () => {
        const auth = await signUp();
        const duplicate = [...allFocus.slice(1), allFocus[1]];

        for (const body of [allFocus.slice(1), duplicate]) {
            const response = await save(auth, body);

            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'blocks',
                statusCodeKey: 'invalidLayout',
                statusCode: 51300,
            });
        }
    });

    it('answers 422 request.validation for an unknown block name', async () => {
        const response = await save(await signUp(), [
            { block: 'noon', type: 'rest' },
        ]);

        expect(response.status).toBe(422);
        expect(response.body).toMatchObject({
            module: 'request',
            statusCodeKey: 'validation',
        });
    });

    it("never shows or changes another user's rows", async () => {
        const first = await signUp();
        const second = await signUp();
        await save(first, allFocus);

        const other = await read(second);

        expect(
            other.body.data.filter(
                (row: { type: string }) => row.type === 'rest',
            ),
        ).toHaveLength(4);
        expect((await read(first)).body.data).toEqual(allFocus);
    });
});
