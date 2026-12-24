import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/notes (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const send = (
        method: 'get' | 'post' | 'put' | 'delete',
        auth: string,
        path: string,
        body?: object,
    ) =>
        request(app.getHttpServer())
            [method](path)
            .set('Authorization', auth)
            .send(body);
    const signUp = async () => {
        const response = await request(app.getHttpServer())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Notes',
                client: 'mobile',
            });
        expect(response.status).toBe(201);

        return `Bearer ${response.body.data.tokens.accessToken as string}`;
    };
    const makeArea = async (auth: string, name: string) =>
        (await send('post', auth, '/v1/areas/create', { name })).body.data
            .id as string;
    const create = (auth: string, body: object) =>
        send('post', auth, '/v1/notes/create', body);
    const texts = async (auth: string) =>
        (await send('get', auth, '/v1/notes/list')).body.data.map(
            (note: { text: string }) => note.text,
        );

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

    it('answers 401 without a token on every endpoint', async () => {
        const id = randomUUID();
        const server = app.getHttpServer();

        for (const response of [
            await request(server).get('/v1/notes/list'),
            await request(server).post('/v1/notes/create').send({}),
            await request(server).put(`/v1/notes/update/${id}`).send({}),
            await request(server).delete(`/v1/notes/delete/${id}`),
            await request(server).post(`/v1/notes/to-task/${id}`).send({}),
        ]) {
            expect(response.status).toBe(401);
        }
    });

    it('keeps notes newest first until they are ticked off, and brings them back', async () => {
        const auth = await signUp();
        const areaId = await makeArea(auth, 'Work');
        const first = await create(auth, { text: '  Call Sara  ', areaId });
        expect(first.status).toBe(201);
        expect(first.body.data).toMatchObject({
            text: 'Call Sara',
            areaId,
            doneAt: null,
        });
        const { id } = first.body.data;
        await create(auth, { text: 'Milk' });
        expect(await texts(auth)).toEqual(['Milk', 'Call Sara']);

        const done = await send('put', auth, `/v1/notes/update/${id}`, {
            done: true,
        });
        expect(typeof done.body.data.doneAt).toBe('string');
        expect(await texts(auth)).toEqual(['Milk']);

        await send('put', auth, `/v1/notes/update/${id}`, {
            done: false,
            areaId: null,
        });
        expect(await texts(auth)).toEqual(['Milk', 'Call Sara']);

        expect(
            (await send('delete', auth, `/v1/notes/delete/${id}`)).status,
        ).toBe(204);
        expect(await texts(auth)).toEqual(['Milk']);
    });

    it('turns a note into one task of this week, also when asked twice at once', async () => {
        const auth = await signUp();
        const areaId = await makeArea(auth, 'Work');
        const { id } = (await create(auth, { text: 'Call Sara', areaId })).body
            .data;
        const path = `/v1/notes/to-task/${id as string}`;

        const answers = await Promise.all([
            send('post', auth, path, {}),
            send('post', auth, path, {}),
        ]);

        expect(
            answers.map(({ status }) => status).sort((a, b) => a - b),
        ).toEqual([201, 404]);
        const tasks = (await send('get', auth, '/v1/tasks/list')).body.data;
        expect(tasks).toHaveLength(1);
        expect(tasks[0]).toMatchObject({
            title: 'Call Sara',
            areaId,
            thisWeek: true,
        });
        expect(await texts(auth)).toEqual([]);
    });

    it('asks a general note for an area before it becomes a task, and keeps it on a refusal', async () => {
        const auth = await signUp();
        const { id } = (await create(auth, { text: 'Milk' })).body.data;

        const refused = await send('post', auth, `/v1/notes/to-task/${id}`, {});
        expect(refused.status).toBe(422);
        expect(refused.body).toMatchObject({
            module: 'notes',
            statusCodeKey: 'areaRequired',
        });
        const unknown = await send('post', auth, `/v1/notes/to-task/${id}`, {
            areaId: randomUUID(),
        });
        expect(unknown.status).toBe(404);
        expect(await texts(auth)).toEqual(['Milk']);
    });

    it('keeps users apart and refuses bad bodies', async () => {
        const [owner, other] = [await signUp(), await signUp()];
        const areaId = await makeArea(owner, 'Work');
        const { id } = (await create(owner, { text: 'Call Sara', areaId })).body
            .data;

        for (const response of [
            await create(other, { text: 'x', areaId }),
            await send('put', other, `/v1/notes/update/${id}`, { text: 'x' }),
            await send('delete', other, `/v1/notes/delete/${id}`),
            await send('post', other, `/v1/notes/to-task/${id}`, {}),
        ]) {
            expect(response.status).toBe(404);
        }
        for (const body of [
            {},
            { text: '   ' },
            { text: 'x'.repeat(201) },
            { text: 'x', extra: 1 },
        ]) {
            expect((await create(owner, body)).status).toBe(422);
        }
        expect(await texts(owner)).toEqual(['Call Sara']);
    });
});
