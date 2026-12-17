import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/tasks (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const server = () => app.getHttpServer();
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Tasks',
                client: 'mobile',
            });
        expect(response.status).toBe(201);

        return `Bearer ${response.body.data.tokens.accessToken as string}`;
    };
    const makeArea = async (auth: string, name: string, subs: string[]) => {
        const area = await request(server())
            .post('/v1/areas/create')
            .set('Authorization', auth)
            .send({ name });
        const updated = await request(server())
            .put(`/v1/areas/update/${area.body.data.id as string}`)
            .set('Authorization', auth)
            .send({ subCategories: subs.map(sub => ({ name: sub })) });

        return updated.body.data as {
            id: string;
            subCategories: { id: string }[];
        };
    };
    const list = (auth: string, query = '') =>
        request(server())
            .get(`/v1/tasks/list${query}`)
            .set('Authorization', auth);
    const create = (auth: string, body: object) =>
        request(server())
            .post('/v1/tasks/create')
            .set('Authorization', auth)
            .send(body);
    const update = (auth: string, id: string, body: object) =>
        request(server())
            .put(`/v1/tasks/update/${id}`)
            .set('Authorization', auth)
            .send(body);
    const remove = (auth: string, id: string) =>
        request(server())
            .delete(`/v1/tasks/delete/${id}`)
            .set('Authorization', auth);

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

        for (const response of [
            await request(server()).get('/v1/tasks/list'),
            await request(server()).post('/v1/tasks/create').send({}),
            await request(server()).put(`/v1/tasks/update/${id}`).send({}),
            await request(server()).delete(`/v1/tasks/delete/${id}`),
        ]) {
            expect(response.status).toBe(401);
        }
    });

    it('creates, lists with filters and derives done or pending, then deletes', async () => {
        const auth = await signUp();
        const work = await makeArea(auth, 'Work', ['Email']);
        const home = await makeArea(auth, 'Home', []);
        const read = await create(auth, {
            title: 'Read',
            notes: 'p. 12',
            areaId: work.id,
            subCategoryId: work.subCategories[0]?.id,
            thisWeek: true,
            isGoal: true,
        });
        expect(read.status).toBe(201);
        expect(read.body.data).toMatchObject({
            title: 'Read',
            subCategoryId: work.subCategories[0]?.id,
            thisWeek: true,
            isGoal: true,
            doneAt: null,
            state: 'pending',
        });
        const cook = (await create(auth, { title: 'Cook', areaId: home.id }))
            .body.data;

        const done = await update(auth, cook.id, { done: true });
        expect(done.status).toBe(200);
        expect(done.body.data.state).toBe('done');
        expect(typeof done.body.data.doneAt).toBe('string');

        const titles = async (query: string) =>
            (await list(auth, query)).body.data.map(
                (task: { title: string }) => task.title,
            );
        expect(await titles('')).toEqual(['Read', 'Cook']);
        expect(await titles('?open=true')).toEqual(['Read']);
        expect(await titles('?thisWeek=false')).toEqual(['Cook']);
        expect(await titles(`?areaId=${home.id}`)).toEqual(['Cook']);

        const reopened = await update(auth, cook.id, { done: false });
        expect(reopened.body.data).toMatchObject({
            doneAt: null,
            state: 'pending',
        });

        const moved = await update(auth, read.body.data.id, {
            areaId: home.id,
        });
        expect(moved.body.data).toMatchObject({
            areaId: home.id,
            subCategoryId: null,
        });

        expect((await remove(auth, cook.id)).status).toBe(204);
        expect(await titles('')).toEqual(['Read']);
    });

    it('answers 422 tasks.areaMismatch for a sub-category of another area', async () => {
        const auth = await signUp();
        const work = await makeArea(auth, 'Work', ['Email']);
        const home = await makeArea(auth, 'Home', []);
        const task = (await create(auth, { title: 'Cook', areaId: home.id }))
            .body.data;

        for (const response of [
            await create(auth, {
                title: 'Cook',
                areaId: home.id,
                subCategoryId: work.subCategories[0]?.id,
            }),
            await update(auth, task.id, {
                subCategoryId: work.subCategories[0]?.id,
            }),
        ]) {
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'tasks',
                statusCodeKey: 'areaMismatch',
                statusCode: 51701,
            });
        }
    });

    it('refuses invalid inputs with 422 request.validation', async () => {
        const auth = await signUp();
        const work = await makeArea(auth, 'Work', []);

        for (const response of [
            await create(auth, { title: '', areaId: work.id }),
            await create(auth, { title: 'x'.repeat(201), areaId: work.id }),
            await create(auth, {
                title: 'A',
                areaId: work.id,
                notes: 'x'.repeat(2001),
            }),
            await create(auth, { title: 'A' }),
            await create(auth, { title: 'A', areaId: 'nope' }),
            await create(auth, { title: 'A', areaId: work.id, done: true }),
            await update(auth, 'not-a-uuid', { title: 'X' }),
            await list(auth, '?open=maybe'),
        ]) {
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
    });

    it("never lists, uses or changes another user's tasks and areas", async () => {
        const owner = await signUp();
        const other = await signUp();
        const work = await makeArea(owner, 'Work', ['Email']);
        const task = (await create(owner, { title: 'Read', areaId: work.id }))
            .body.data;
        const home = await makeArea(other, 'Home', []);

        expect((await list(other)).body.data).toEqual([]);
        expect((await list(other, `?areaId=${work.id}`)).body.data).toEqual([]);
        for (const response of [
            await update(other, task.id, { title: 'Hacked' }),
            await update(other, task.id, { done: true }),
            await remove(other, task.id),
            await create(other, { title: 'X', areaId: work.id }),
            await create(other, {
                title: 'X',
                areaId: home.id,
                subCategoryId: work.subCategories[0]?.id,
            }),
        ]) {
            expect(response.status).toBe(404);
            expect(response.body).toMatchObject({
                module: 'tasks',
                statusCodeKey: 'notFound',
            });
        }
        expect((await list(owner)).body.data).toEqual([task]);
    });
});
