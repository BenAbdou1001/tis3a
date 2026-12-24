import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/sessions (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    let sessionsDomain: SessionsDomain;
    // Wednesday 16 December 2026, 12:00 in Algiers (UTC+1): the week runs Monday 14th to Sunday 20th.
    let now = new Date('2026-12-16T11:00:00.000Z');
    const today = '2026-12-16';
    const server = () => app.getHttpServer();
    const algiers = {
        lat: 36.7,
        lng: 3.0,
        timezone: 'Africa/Algiers',
        city: 'Algiers',
        countryCode: 'DZ',
    };
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Sessions',
                client: 'mobile',
            });
        expect(response.status).toBe(201);
        const auth = `Bearer ${response.body.data.tokens.accessToken as string}`;
        const located = await request(server())
            .put('/v1/me/settings')
            .set('Authorization', auth)
            .send({ location: algiers });
        expect(located.status).toBe(200);
        const area = await request(server())
            .post('/v1/areas/create')
            .set('Authorization', auth)
            .send({ name: 'Work' });
        expect(area.status).toBe(201);
        const areaId = area.body.data.id as string;
        const updated = await request(server())
            .put(`/v1/areas/update/${areaId}`)
            .set('Authorization', auth)
            .send({ subCategories: [{ name: 'Writing' }] });
        expect(updated.status).toBe(200);

        return {
            auth,
            areaId,
            subCategoryId: updated.body.data.subCategories[0].id as string,
        };
    };
    const makeTask = async (auth: string, areaId: string) =>
        (
            await request(server())
                .post('/v1/tasks/create')
                .set('Authorization', auth)
                .send({ title: 'Draft', areaId, thisWeek: true })
        ).body.data.id as string;
    const taskState = async (auth: string, id: string) =>
        (
            (
                await request(server())
                    .get('/v1/tasks/list')
                    .set('Authorization', auth)
            ).body.data as { id: string; state: string }[]
        ).find(task => task.id === id)?.state;
    const create = (auth: string, body: object) =>
        request(server())
            .post('/v1/sessions/create')
            .set('Authorization', auth)
            .send(body);
    const list = (auth: string, from = '2026-12-14', to = '2026-12-20') =>
        request(server())
            .get(`/v1/sessions/list?from=${from}&to=${to}`)
            .set('Authorization', auth);
    const remove = (auth: string, id: string) =>
        request(server())
            .delete(`/v1/sessions/delete/${id}`)
            .set('Authorization', auth);
    const restore = (auth: string, id: string) =>
        request(server())
            .post(`/v1/sessions/restore/${id}`)
            .set('Authorization', auth);
    const timer = (auth: string, action = '', body: object = {}) =>
        action
            ? request(server())
                  .post(`/v1/sessions/timer/${action}`)
                  .set('Authorization', auth)
                  .send(body)
            : request(server())
                  .get('/v1/sessions/timer')
                  .set('Authorization', auth);
    const userIdOf = async (auth: string) =>
        (await request(server()).get('/v1/me').set('Authorization', auth)).body
            .data.id as string;
    const act = (token: unknown) =>
        request(server()).post('/v1/sessions/timer/action').send({ token });
    const later = (seconds: number) => {
        now = new Date(now.getTime() + seconds * 1000);
    };
    const at = (areaId: string, startMinute: number, minutes: number) => ({
        areaId,
        date: today,
        startMinute,
        minutes,
    });

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = readDatabaseUrl();
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';
        const { AppModule } = await import('@app/app.module');
        const { ClockService } =
            await import('@common/clock/services/clock.service');
        const { SessionsDomain: Sessions } =
            await import('@modules/sessions/domains/sessions.domain');
        // Tokens are checked against the same fixed clock, so signing up under it keeps them valid.
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(ClockService)
            .useValue({ now: () => now })
            .compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();
        sessionsDomain = app.get(Sessions, { strict: false });
    }, 60_000);

    afterAll(async () => {
        await app?.close();
    });

    beforeEach(() => {
        now = new Date('2026-12-16T11:00:00.000Z');
    });

    it('answers 401 without a token on every endpoint', async () => {
        const id = randomUUID();
        for (const response of [
            await request(server()).get(
                '/v1/sessions/list?from=2026-12-14&to=2026-12-20',
            ),
            await request(server()).post('/v1/sessions/create').send({}),
            await request(server()).delete(`/v1/sessions/delete/${id}`),
            await request(server()).post(`/v1/sessions/restore/${id}`),
            await request(server()).get('/v1/sessions/timer'),
            ...(await Promise.all(
                ['start', 'pause', 'resume', 'stop', 'restore'].map(action =>
                    request(server())
                        .post(`/v1/sessions/timer/${action}`)
                        .send({}),
                ),
            )),
        ]) {
            expect(response.status).toBe(401);
        }
    });

    it('logs a session by hand and lists it with its names', async () => {
        const { auth, areaId, subCategoryId } = await signUp();
        const taskId = await makeTask(auth, areaId);

        const created = await create(auth, {
            ...at(areaId, 540, 60),
            subCategoryId,
            taskId,
        });

        expect(created.status).toBe(201);
        expect(created.body.data).toMatchObject({
            areaId,
            areaName: 'Work',
            subCategoryId,
            subCategoryName: 'Writing',
            taskId,
            taskTitle: 'Draft',
            date: today,
            startMinute: 540,
            minutes: 60,
            startedAt: '2026-12-16T08:00:00.000Z',
            block: 'after_fajr',
            source: 'manual',
        });
        expect((await list(auth)).body.data).toEqual([created.body.data]);
        expect(
            (await list(auth, '2026-12-17', '2026-12-20')).body.data,
        ).toEqual([]);
    });

    it('refuses an overlap, a future end, a later date, last week or 8 days back with its key', async () => {
        const { auth, areaId } = await signUp();
        const first = await create(auth, at(areaId, 540, 60));
        expect(first.status).toBe(201);

        const overlap = await create(auth, at(areaId, 570, 60));
        expect(overlap.status).toBe(422);
        expect(overlap.body).toMatchObject({
            module: 'sessions',
            statusCodeKey: 'overlap',
            statusCode: 51901,
            metadata: {
                session: {
                    id: first.body.data.id,
                    date: today,
                    startMinute: 540,
                    minutes: 60,
                },
            },
        });
        // Touching the end of another session is not an overlap.
        expect((await create(auth, at(areaId, 600, 30))).status).toBe(201);

        for (const [body, key] of [
            // ends 12:01, now is 12:00
            [at(areaId, 691, 30), 'inFuture'],
            [{ ...at(areaId, 540, 30), date: '2026-12-17' }, 'inFuture'],
            [{ ...at(areaId, 540, 30), date: '2026-12-13' }, 'outOfWindow'],
            [{ ...at(areaId, 540, 30), date: '2026-12-08' }, 'outOfWindow'],
        ] as const) {
            const response = await create(auth, body);
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'sessions',
                statusCodeKey: key,
            });
        }
        // An earlier day of this week is fine; ending exactly now too.
        expect(
            (await create(auth, { ...at(areaId, 540, 30), date: '2026-12-14' }))
                .status,
        ).toBe(201);
        expect((await create(auth, at(areaId, 690, 30))).status).toBe(201);
    });

    it('refuses invalid inputs with their documented status codes and keys', async () => {
        const { auth, areaId } = await signUp();
        const other = await signUp();

        for (const response of [
            await create(auth, { ...at(areaId, 540, 0) }),
            await create(auth, { ...at(areaId, 540, 1441) }),
            await create(auth, { ...at(areaId, 1440, 1) }),
            await create(auth, { ...at(areaId, 1430, 20) }),
            await create(auth, { ...at(areaId, 540, 30), date: '2026-02-30' }),
            await create(auth, { ...at(areaId, 540, 1.5) }),
            await create(auth, { ...at(areaId, 540, 30), extra: true }),
            await create(auth, { ...at('not-a-uuid', 540, 30) }),
            await list(auth, '2026-12-20', '2026-12-14'),
            // 43 days
            await list(auth, '2026-10-31', '2026-12-12'),
            await list(auth, 'yesterday', '2026-12-14'),
            await remove(auth, 'not-a-uuid'),
        ]) {
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
        expect((await list(auth, '2026-11-09', '2026-12-20')).status).toBe(200);
        for (const body of [
            at(randomUUID(), 540, 30),
            at(other.areaId, 540, 30),
            { ...at(areaId, 540, 30), subCategoryId: other.subCategoryId },
            { ...at(areaId, 540, 30), taskId: randomUUID() },
        ]) {
            const response = await create(auth, body);
            expect(response.status).toBe(404);
            expect(response.body).toMatchObject({
                module: 'sessions',
                statusCodeKey: 'notFound',
                statusCode: 51900,
            });
        }
    });

    it('files a session starting 1 minute before a block boundary under the earlier block', async () => {
        const { auth, areaId } = await signUp();
        const blocks = (
            await request(server())
                .get(`/v1/days/get/${today}`)
                .set('Authorization', auth)
        ).body.data.blocks as { name: string; start: string; end: string }[];
        const afterFajr = blocks.find(b => b.name === 'after_fajr');
        const [h, m] = (afterFajr?.end ?? '').split(':').map(Number);
        const boundary = (h as number) * 60 + (m as number);

        const before = await create(auth, at(areaId, boundary - 1, 1));
        const on = await create(auth, at(areaId, boundary, 1));

        expect(before.body.data.block).toBe('after_fajr');
        expect(on.body.data.block).toBe('before_dhuhr');
    });

    it('deletes a session, restores it unchanged, and lets the purge remove old deletions', async () => {
        const { auth, areaId } = await signUp();
        const created = (await create(auth, at(areaId, 540, 45))).body.data;

        expect((await remove(auth, created.id)).status).toBe(204);
        expect((await list(auth)).body.data).toEqual([]);
        expect((await remove(auth, created.id)).status).toBe(404);

        const restored = await restore(auth, created.id);
        expect(restored.status).toBe(200);
        expect(restored.body.data).toEqual(created);
        expect((await list(auth)).body.data).toEqual([created]);
        expect((await restore(auth, created.id)).status).toBe(404);

        // Restoring refuses a session whose time another one took meanwhile.
        await remove(auth, created.id);
        const taker = (await create(auth, at(areaId, 560, 10))).body.data;
        const blocked = await restore(auth, created.id);
        expect(blocked.status).toBe(422);
        expect(blocked.body).toMatchObject({
            statusCodeKey: 'overlap',
            metadata: { session: { id: taker.id } },
        });

        // A day and a minute later the deletion is out of reach and purged.
        now = new Date(now.getTime() + 86_460_000);
        expect(await sessionsDomain.purge()).toBeGreaterThanOrEqual(1);
        now = new Date('2026-12-16T11:00:00.000Z');
        expect((await restore(auth, created.id)).status).toBe(404);
    });

    it('reads a task in progress once it has a session, and keeps the session when the task is deleted', async () => {
        const { auth, areaId } = await signUp();
        const taskId = await makeTask(auth, areaId);
        expect(await taskState(auth, taskId)).toBe('pending');

        const session = (await create(auth, { ...at(areaId, 540, 50), taskId }))
            .body.data;
        expect(await taskState(auth, taskId)).toBe('in_progress');

        await remove(auth, session.id);
        expect(await taskState(auth, taskId)).toBe('pending');
        await restore(auth, session.id);

        const deleted = await request(server())
            .delete(`/v1/tasks/delete/${taskId}`)
            .set('Authorization', auth);
        expect(deleted.status).toBe(204);
        expect((await list(auth)).body.data).toEqual([
            { ...session, taskId: null, taskTitle: null },
        ]);
    });

    it("never reads, deletes or restores another user's sessions", async () => {
        const owner = await signUp();
        const other = await signUp();
        const session = (await create(owner.auth, at(owner.areaId, 540, 30)))
            .body.data;

        expect((await list(other.auth)).body.data).toEqual([]);
        expect((await remove(other.auth, session.id)).status).toBe(404);
        await remove(owner.auth, session.id);
        const restored = await restore(other.auth, session.id);
        expect(restored.status).toBe(404);
        expect(restored.body).toMatchObject({
            module: 'sessions',
            statusCodeKey: 'notFound',
        });
        // The other user's own session at the same time is no overlap for the owner.
        expect(
            (await create(other.auth, at(other.areaId, 540, 30))).status,
        ).toBe(201);
        expect((await restore(owner.auth, session.id)).status).toBe(200);
    });

    it('starts one timer, refuses a second with 409 and reads it with the server clock', async () => {
        const { auth, areaId, subCategoryId } = await signUp();
        const taskId = await makeTask(auth, areaId);
        expect((await timer(auth)).body).toEqual({ data: null });

        const started = await timer(auth, 'start', {
            areaId,
            subCategoryId,
            taskId,
            targetMinutes: 60,
            oneOff: true,
        });
        expect(started.status).toBe(200);
        expect(started.body.data).toEqual({
            areaId,
            subCategoryId,
            taskId,
            block: expect.any(String),
            startedAt: '2026-12-16T11:00:00.000Z',
            targetMinutes: 60,
            pausedAt: null,
            pausedSeconds: 0,
            oneOff: true,
            serverNow: '2026-12-16T11:00:00.000Z',
        });

        later(30);
        const again = await timer(auth, 'start', { areaId });
        expect(again.status).toBe(409);
        expect(again.body).toMatchObject({
            module: 'sessions',
            statusCodeKey: 'timerRunning',
            statusCode: 51904,
        });
        expect((await timer(auth)).body.data).toEqual({
            ...started.body.data,
            serverNow: '2026-12-16T11:00:30.000Z',
        });
    });

    it('stops with the exact elapsed time after pause and resume cycles, idempotent both ways', async () => {
        const { auth, areaId } = await signUp();
        const taskId = await makeTask(auth, areaId);
        await timer(auth, 'start', { areaId, taskId });

        later(100);
        const paused = (await timer(auth, 'pause')).body.data;
        expect(paused.pausedAt).toBe('2026-12-16T11:01:40.000Z');
        later(20);
        expect((await timer(auth, 'pause')).body.data).toEqual({
            ...paused,
            serverNow: '2026-12-16T11:02:00.000Z',
        });
        later(30);
        const resumed = (await timer(auth, 'resume')).body.data;
        expect(resumed).toMatchObject({ pausedAt: null, pausedSeconds: 50 });
        expect((await timer(auth, 'resume')).body.data.pausedSeconds).toBe(50);
        later(200);
        await timer(auth, 'pause');
        later(120);
        await timer(auth, 'resume');
        later(10);

        // 100 + 200 + 10 = 310 s counted, 170 s paused: 5 minutes.
        const stopped = await timer(auth, 'stop');
        expect(stopped.status).toBe(200);
        expect(stopped.body.data).toMatchObject({
            discarded: false,
            askFinishTask: true,
            session: {
                areaId,
                taskId,
                taskTitle: 'Draft',
                startedAt: '2026-12-16T11:00:00.000Z',
                minutes: 5,
                date: today,
                startMinute: 720,
                source: 'timer',
            },
        });
        expect((await timer(auth)).body).toEqual({ data: null });
        expect((await list(auth)).body.data).toEqual([
            stopped.body.data.session,
        ]);
        expect(await taskState(auth, taskId)).toBe('in_progress');
    });

    it('discards 299 s, restores it within 5 s with its start, and saves 300 s as 5 minutes', async () => {
        const { auth, areaId } = await signUp();
        await timer(auth, 'start', { areaId });

        later(299);
        const discarded = await timer(auth, 'stop');
        expect(discarded.body.data).toEqual({
            discarded: true,
            restoreToken: expect.any(String),
        });
        expect((await timer(auth)).body).toEqual({ data: null });
        expect((await list(auth)).body.data).toEqual([]);

        later(5);
        expect(
            (await timer(auth, 'restore', { restoreToken: randomUUID() }))
                .status,
        ).toBe(404);
        const restored = await timer(auth, 'restore', {
            restoreToken: discarded.body.data.restoreToken,
        });
        expect(restored.status).toBe(200);
        expect(restored.body.data.startedAt).toBe('2026-12-16T11:00:00.000Z');
        expect(
            (
                await timer(auth, 'restore', {
                    restoreToken: discarded.body.data.restoreToken,
                })
            ).status,
        ).toBe(404);

        // Restored with its first start: 304 s counted, saved as 5 minutes.
        const late = (await timer(auth, 'stop')).body.data;
        expect(late.session.minutes).toBe(5);
        await timer(auth, 'start', { areaId });
        // Short jumps: the access token lives 900 s on this clock.
        later(10);
        const token = (await timer(auth, 'stop')).body.data.restoreToken;
        later(6);
        const expired = await timer(auth, 'restore', { restoreToken: token });
        expect(expired.status).toBe(404);
        expect(expired.body).toMatchObject({
            module: 'sessions',
            statusCodeKey: 'noTimer',
            statusCode: 51905,
        });

        // A discarded timer does not block a new start.
        const fresh = await timer(auth, 'start', { areaId });
        expect(fresh.status).toBe(200);
        later(300);
        expect((await timer(auth, 'stop')).body.data.session.minutes).toBe(5);
    });

    it('changes and clears the task of the running timer without touching its time', async () => {
        const { auth, areaId } = await signUp();
        const taskId = await makeTask(auth, areaId);
        const setTask = (body: object) =>
            request(server())
                .put('/v1/sessions/timer/task')
                .set('Authorization', auth)
                .send(body);
        expect((await setTask({ taskId })).status).toBe(404);
        const started = (await timer(auth, 'start', { areaId })).body.data;
        later(60);

        const picked = await setTask({ taskId });
        expect(picked.status).toBe(200);
        expect(picked.body.data).toMatchObject({
            taskId,
            startedAt: started.startedAt,
        });
        const other = await signUp();
        const foreign = await makeTask(other.auth, other.areaId);
        expect((await setTask({ taskId: foreign })).status).toBe(404);
        expect((await setTask({})).status).toBe(422);
        expect((await timer(auth)).body.data.taskId).toBe(taskId);
        expect((await setTask({ taskId: null })).body.data.taskId).toBeNull();
        expect(
            (await request(server()).put('/v1/sessions/timer/task').send({}))
                .status,
        ).toBe(401);
    });

    it('refuses a stop overlapping a logged session and keeps the timer running', async () => {
        const { auth, areaId } = await signUp();
        const taskId = await makeTask(auth, areaId);
        await timer(auth, 'start', { areaId, taskId });
        later(840);
        // 12:05–12:10, logged by hand while the timer ran.
        const manual = (await create(auth, at(areaId, 725, 5))).body.data;

        const refused = await timer(auth, 'stop');
        expect(refused.status).toBe(422);
        expect(refused.body).toMatchObject({
            statusCodeKey: 'overlap',
            metadata: { session: { id: manual.id } },
        });
        expect((await timer(auth)).body.data).toMatchObject({ taskId });
        // No delete here: the repository spec purges deleted sessions of every user and counts them.
        expect((await list(auth)).body.data).toEqual([manual]);
    });

    it('refuses invalid timer inputs and a missing timer with their keys', async () => {
        const { auth, areaId } = await signUp();
        const other = await signUp();

        for (const response of [
            await timer(auth, 'start', { areaId, targetMinutes: 45 }),
            await timer(auth, 'start', { areaId, oneOff: 'yes' }),
            await timer(auth, 'start', { areaId, extra: true }),
            await timer(auth, 'start', { areaId: 'not-a-uuid' }),
            await timer(auth, 'start', {}),
            await timer(auth, 'restore', { restoreToken: 'nope' }),
        ]) {
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
        for (const body of [
            { areaId: randomUUID() },
            { areaId: other.areaId },
            { areaId, subCategoryId: other.subCategoryId },
            { areaId, taskId: randomUUID() },
        ]) {
            const response = await timer(auth, 'start', body);
            expect(response.status).toBe(404);
            expect(response.body).toMatchObject({ statusCodeKey: 'notFound' });
        }
        for (const action of ['pause', 'resume', 'stop']) {
            const response = await timer(auth, action);
            expect(response.status).toBe(404);
            expect(response.body).toMatchObject({
                module: 'sessions',
                statusCodeKey: 'noTimer',
            });
        }
    });

    it("never reads, changes or restores another user's timer", async () => {
        const owner = await signUp();
        const other = await signUp();
        const started = (
            await timer(owner.auth, 'start', { areaId: owner.areaId })
        ).body.data;

        expect((await timer(other.auth)).body).toEqual({ data: null });
        for (const action of ['pause', 'resume', 'stop']) {
            expect((await timer(other.auth, action)).status).toBe(404);
        }
        expect(
            (await timer(other.auth, 'start', { areaId: other.areaId })).status,
        ).toBe(200);
        later(60);
        expect((await timer(owner.auth)).body.data).toMatchObject({
            startedAt: started.startedAt,
            pausedAt: null,
        });

        const token = (await timer(owner.auth, 'stop')).body.data.restoreToken;
        expect(
            (await timer(other.auth, 'restore', { restoreToken: token }))
                .status,
        ).toBe(404);
        expect(
            (await timer(owner.auth, 'restore', { restoreToken: token }))
                .status,
        ).toBe(200);
    });

    it('pauses and stops from single-use action tokens that expire after 5 minutes', async () => {
        const { auth, areaId } = await signUp();
        const userId = await userIdOf(auth);
        expect(await sessionsDomain.issueTimerActions(userId)).toBeNull();
        await timer(auth, 'start', { areaId });

        const first = await sessionsDomain.issueTimerActions(userId);
        // a newer reminder replaces the tokens of the one before
        const tokens = await sessionsDomain.issueTimerActions(userId);
        expect((await act(first?.pause)).status).toBe(401);
        later(60);
        expect((await act(tokens?.pause)).status).toBe(204);
        expect((await timer(auth)).body.data.pausedAt).toBe(now.toISOString());
        const reused = await act(tokens?.pause);
        expect(reused.status).toBe(401);
        expect(reused.body).toMatchObject({
            module: 'sessions',
            statusCodeKey: 'actionTokenInvalid',
            statusCode: 51906,
        });

        // 60 s counted: under 300 s the stop discards the timer and saves nothing
        expect((await act(tokens?.stop)).status).toBe(204);
        expect((await timer(auth)).body).toEqual({ data: null });
        expect((await list(auth)).body.data).toEqual([]);
        expect((await act(tokens?.stop)).status).toBe(401);

        await timer(auth, 'start', { areaId });
        const late = await sessionsDomain.issueTimerActions(userId);
        later(300);
        expect((await act(late?.pause)).status).toBe(401);
        expect((await timer(auth)).body.data.pausedAt).toBeNull();
    });

    it('refuses malformed action bodies with 422 request.validation', async () => {
        for (const body of [
            {},
            { token: 'nope' },
            { token: `play.${'a'.repeat(43)}` },
            { token: `pause.${'a'.repeat(43)}`, extra: true },
        ]) {
            const response = await request(server())
                .post('/v1/sessions/timer/action')
                .send(body);
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
        expect((await act(`stop.${'a'.repeat(43)}`)).status).toBe(401);
    });

    it("acts only on the token owner's timer", async () => {
        const owner = await signUp();
        const other = await signUp();
        await timer(owner.auth, 'start', { areaId: owner.areaId });
        await timer(other.auth, 'start', { areaId: other.areaId });
        const tokens = await sessionsDomain.issueTimerActions(
            await userIdOf(owner.auth),
        );

        expect((await act(tokens?.pause)).status).toBe(204);
        expect((await timer(owner.auth)).body.data.pausedAt).not.toBeNull();
        expect((await timer(other.auth)).body.data.pausedAt).toBeNull();
    });

    it('limits timer starts to 30 a minute per user', async () => {
        const { auth, areaId } = await signUp();
        const statuses: number[] = [];
        for (let i = 0; i < 31; i += 1) {
            statuses.push((await timer(auth, 'start', { areaId })).status);
        }

        expect(statuses.slice(0, 30)).not.toContain(429);
        expect(statuses[30]).toBe(429);

        // Another user behind the same IP keeps the full budget.
        const other = await signUp();
        expect(
            (await timer(other.auth, 'start', { areaId: other.areaId })).status,
        ).toBe(200);
    });
});
