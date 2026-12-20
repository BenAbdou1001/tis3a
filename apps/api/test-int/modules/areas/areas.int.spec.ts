import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SWATCHES } from '@tis3a/contracts';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/areas (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const server = () => app.getHttpServer();
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Areas',
                client: 'mobile',
            });
        expect(response.status).toBe(201);

        return `Bearer ${response.body.data.tokens.accessToken as string}`;
    };
    const list = (auth: string) =>
        request(server()).get('/v1/areas/list').set('Authorization', auth);
    const create = (auth: string, body: object) =>
        request(server())
            .post('/v1/areas/create')
            .set('Authorization', auth)
            .send(body);
    const update = (auth: string, id: string, body: object) =>
        request(server())
            .put(`/v1/areas/update/${id}`)
            .set('Authorization', auth)
            .send(body);

    const archive = (auth: string, id: string) =>
        request(server())
            .post(`/v1/areas/archive/${id}`)
            .set('Authorization', auth);
    const createTask = async (auth: string, areaId: string, title: string) =>
        (
            await request(server())
                .post('/v1/tasks/create')
                .set('Authorization', auth)
                .send({ areaId, title })
        ).body.data as { id: string; title: string };
    const markDone = (auth: string, id: string) =>
        request(server())
            .put(`/v1/tasks/update/${id}`)
            .set('Authorization', auth)
            .send({ done: true });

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

        expect((await request(server()).get('/v1/areas/list')).status).toBe(
            401,
        );
        expect(
            (
                await request(server())
                    .post('/v1/areas/create')
                    .send({ name: 'A' })
            ).status,
        ).toBe(401);
        expect(
            (await request(server()).put(`/v1/areas/update/${id}`).send({}))
                .status,
        ).toBe(401);
        expect(
            (await request(server()).post(`/v1/areas/archive/${id}`)).status,
        ).toBe(401);
    });

    it('refuses to archive an area with open tasks (409 listing them), then archives it once they are done', async () => {
        const auth = await signUp();
        const work = (await create(auth, { name: 'Work' })).body.data;
        const home = (await create(auth, { name: 'Home' })).body.data;
        const draft = await createTask(auth, work.id, 'Draft');
        const finished = await createTask(auth, work.id, 'Finished');
        expect((await markDone(auth, finished.id)).status).toBe(200);

        const refused = await archive(auth, work.id);

        expect(refused.status).toBe(409);
        expect(refused.body).toMatchObject({
            module: 'areas',
            statusCodeKey: 'hasOpenTasks',
            statusCode: 51602,
            metadata: { tasks: [{ id: draft.id, title: 'Draft' }] },
        });

        expect((await markDone(auth, draft.id)).status).toBe(200);
        expect((await archive(auth, work.id)).status).toBe(204);
        expect((await list(auth)).body.data).toEqual([home]);
        // Archived: no longer addressable, and its name is free again.
        expect((await archive(auth, work.id)).status).toBe(404);
        expect((await create(auth, { name: 'Work' })).status).toBe(201);
        // Reopening a task of the archived area would leave it with an open task.
        const reopen = await request(server())
            .put(`/v1/tasks/update/${draft.id}`)
            .set('Authorization', auth)
            .send({ done: false });
        expect(reopen.status).toBe(404);
        expect(reopen.body).toMatchObject({
            module: 'tasks',
            statusCodeKey: 'notFound',
        });
    });

    it('never leaves an open task in an archived area when a task create races the archive', async () => {
        const auth = await signUp();
        for (let round = 0; round < 5; round += 1) {
            const area = (await create(auth, { name: `Race ${round}` })).body
                .data;

            const [archived, task] = await Promise.all([
                archive(auth, area.id),
                request(server())
                    .post('/v1/tasks/create')
                    .set('Authorization', auth)
                    .send({ areaId: area.id, title: 'Late' }),
            ]);

            // Either the task wins (409, task kept) or the archive wins (204, task refused): never both through.
            expect(
                [archived.status, task.status].sort((a, b) => a - b),
            ).toEqual(archived.status === 204 ? [204, 404] : [201, 409]);
        }
    });

    it('refuses an invalid id with 422 request.validation and an unknown one with 404 areas.notFound', async () => {
        const auth = await signUp();

        const invalid = await archive(auth, 'not-a-uuid');
        const unknown = await archive(auth, randomUUID());

        expect(invalid.status).toBe(422);
        expect(invalid.body).toMatchObject({
            module: 'request',
            statusCodeKey: 'validation',
        });
        expect(unknown.status).toBe(404);
        expect(unknown.body).toMatchObject({
            module: 'areas',
            statusCodeKey: 'notFound',
        });
    });

    it("never archives another user's area", async () => {
        const owner = await signUp();
        const other = await signUp();
        const area = (await create(owner, { name: 'Work' })).body.data;

        const response = await archive(other, area.id);

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
            module: 'areas',
            statusCodeKey: 'notFound',
        });
        expect((await list(owner)).body.data).toEqual([area]);
    });

    it('gives 9 areas 8 distinct swatches then reuses the first, in creation order', async () => {
        const auth = await signUp();
        for (let index = 1; index <= 9; index += 1) {
            expect((await create(auth, { name: `Area ${index}` })).status).toBe(
                201,
            );
        }

        const response = await list(auth);

        expect(response.status).toBe(200);
        expect(
            response.body.data.map((area: { swatch: string }) => area.swatch),
        ).toEqual([...SWATCHES, 'violet']);
        expect(
            response.body.data.map(
                (area: { position: number }) => area.position,
            ),
        ).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    });

    it('answers 409 areas.nameTaken on a create or rename to an existing name in another case', async () => {
        const auth = await signUp();
        await create(auth, { name: 'Work' });
        const study = await create(auth, { name: 'Study', swatch: 'teal' });
        expect(study.body.data).toMatchObject({ swatch: 'teal', position: 1 });

        for (const response of [
            await create(auth, { name: 'work' }),
            await update(auth, study.body.data.id, { name: 'WORK' }),
        ]) {
            expect(response.status).toBe(409);
            expect(response.body).toMatchObject({
                module: 'areas',
                statusCodeKey: 'nameTaken',
                statusCode: 51601,
            });
        }
    });

    it('renames, recolors, moves and replaces sub-categories', async () => {
        const auth = await signUp();
        await create(auth, { name: 'Work' });
        const study = (await create(auth, { name: 'Study' })).body.data;
        const first = await update(auth, study.id, {
            subCategories: [{ name: 'Maths' }, { name: 'Arabic' }],
        });
        const [maths] = first.body.data.subCategories;

        const response = await update(auth, study.id, {
            name: 'Studies',
            swatch: 'khaki',
            position: 0,
            subCategories: [
                { id: maths.id, name: 'Algebra' },
                { name: 'Fiqh' },
            ],
        });

        expect(response.status).toBe(200);
        expect(response.body.data).toMatchObject({
            name: 'Studies',
            swatch: 'khaki',
            position: 0,
            subCategories: [
                { id: maths.id, name: 'Algebra' },
                { name: 'Fiqh' },
            ],
        });
        expect(
            (await list(auth)).body.data.map(
                (area: { name: string }) => area.name,
            ),
        ).toEqual(['Studies', 'Work']);
    });

    it('refuses invalid inputs with 422 request.validation', async () => {
        const auth = await signUp();
        const area = (await create(auth, { name: 'Work' })).body.data;

        for (const response of [
            await create(auth, { name: '' }),
            await create(auth, { name: 'x'.repeat(41) }),
            await create(auth, { name: 'A', swatch: 'pink' }),
            await update(auth, area.id, { position: -1 }),
            await update(auth, area.id, {
                subCategories: [{ name: 'Email' }, { name: 'EMAIL' }],
            }),
            await update(auth, 'not-a-uuid', { name: 'X' }),
        ]) {
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
    });

    it("never lists or changes another user's areas", async () => {
        const owner = await signUp();
        const other = await signUp();
        const area = (await create(owner, { name: 'Work' })).body.data;
        await update(owner, area.id, { subCategories: [{ name: 'Email' }] });
        const sub = (await list(owner)).body.data[0].subCategories[0];
        const otherArea = (await create(other, { name: 'Home' })).body.data;

        expect((await list(other)).body.data).toEqual([otherArea]);
        const changes = [
            await update(other, area.id, { name: 'Hacked' }),
            await update(other, otherArea.id, {
                subCategories: [{ id: sub.id, name: 'Stolen' }],
            }),
        ];
        for (const response of changes) {
            expect(response.status).toBe(404);
            expect(response.body).toMatchObject({
                module: 'areas',
                statusCodeKey: 'notFound',
            });
        }
        expect((await list(owner)).body.data).toEqual([
            { ...area, subCategories: [sub] },
        ]);
    });
});
