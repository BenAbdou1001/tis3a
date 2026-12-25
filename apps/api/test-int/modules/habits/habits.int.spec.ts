import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { HabitsSchema } from '@modules/habits/dtos/habits.dto';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('Habits: /v1/habits (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    // Saturday 19 December 2026, 08:00 in Algiers (UTC+1): before Asr.
    const morning = new Date('2026-12-19T07:00:00.000Z');
    let now = morning;
    const server = () => app.getHttpServer();
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Habit',
                client: 'mobile',
            });
        expect(response.status).toBe(201);
        const auth = `Bearer ${response.body.data.tokens.accessToken as string}`;
        const put = await request(server())
            .put('/v1/me/settings')
            .set('Authorization', auth)
            .send({
                location: {
                    lat: 36.7,
                    lng: 3.0,
                    timezone: 'Africa/Algiers',
                    city: 'Algiers',
                    countryCode: 'DZ',
                },
            });
        expect(put.status).toBe(200);

        return auth;
    };
    const call = (
        auth: string,
        method: 'get' | 'post' | 'put' | 'delete',
        path: string,
        body?: object,
    ) => {
        const req = request(server())[method](path).set('Authorization', auth);

        return body ? req.send(body) : req;
    };
    const create = async (auth: string, body: object = {}) => {
        const response = await call(auth, 'post', '/v1/habits/create', {
            name: 'Quran',
            block: 'before_asr',
            minutes: 60,
            ...body,
        });
        expect(response.status).toBe(201);

        return HabitsSchema.parse(response.body.data);
    };
    const asr = async (auth: string) => {
        const response = await call(auth, 'get', '/v1/days/get/2026-12-19');

        return (
            response.body.data.prayers as { name: string; time: string }[]
        ).find(prayer => prayer.name === 'asr')?.time;
    };

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = readDatabaseUrl();
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';
        const { AppModule } = await import('@app/app.module');
        const { ClockService } =
            await import('@common/clock/services/clock.service');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(ClockService)
            .useValue({ now: () => now })
            .compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();
    }, 60_000);

    afterAll(async () => {
        await app?.close();
    });

    beforeEach(() => {
        now = morning;
    });

    it('answers 401 without a token', async () => {
        expect((await request(server()).get('/v1/habits/list')).status).toBe(
            401,
        );
    });

    it('creates a before_asr habit of 60 minutes whose window ends at Asr', async () => {
        const auth = await signUp();

        const habit = await create(auth);

        expect(habit.window.end).toBe(await asr(auth));
        expect(habit).toMatchObject({
            swatch: 'violet',
            position: 0,
            status: 'upcoming',
            window: { block: 'before_asr', moved: false },
        });
    });

    it('refuses 45 minutes with 422 request.validation', async () => {
        const auth = await signUp();

        const response = await call(auth, 'post', '/v1/habits/create', {
            name: 'Walk',
            block: 'after_asr',
            minutes: 45,
        });

        expect(response.status).toBe(422);
        expect(response.body.module).toBe('request');
    });

    it('updates, then archives: the list drops it and it cannot be checked', async () => {
        const auth = await signUp();
        const habit = await create(auth);
        expect((await create(auth, { name: 'Walk' })).position).toBe(1);

        const updated = await call(
            auth,
            'put',
            `/v1/habits/update/${habit.id}`,
            { name: 'Read', minutes: 30 },
        );
        expect(updated.status).toBe(200);
        expect(updated.body.data).toMatchObject({ name: 'Read', minutes: 30 });

        expect(
            (await call(auth, 'delete', `/v1/habits/delete/${habit.id}`))
                .status,
        ).toBe(204);
        expect(
            (await call(auth, 'get', '/v1/habits/list')).body.data.map(
                (h: { name: string }) => h.name,
            ),
        ).toEqual(['Walk']);
        const check = await call(auth, 'post', `/v1/habits/check/${habit.id}`);
        expect(check.status).toBe(404);
        expect(check.body.statusCodeKey).toBe('notFound');
    });

    it('records a check after the window as late; a second check answers 409', async () => {
        // 22:00 in Algiers, long after Asr; signed in then, so the access token is fresh.
        const night = new Date('2026-12-19T21:00:00.000Z');
        now = night;
        const auth = await signUp();
        now = morning;
        const habit = await create(auth);
        now = night;

        const listed = await call(auth, 'get', '/v1/habits/list');
        expect(listed.body.data[0].status).toBe('missed');
        const first = await call(auth, 'post', `/v1/habits/check/${habit.id}`);
        expect(first.status).toBe(201);
        expect(first.body.data.status).toBe('late');

        const second = await call(auth, 'post', `/v1/habits/check/${habit.id}`);
        expect(second.status).toBe(409);
        expect(second.body).toMatchObject({
            module: 'habits',
            statusCodeKey: 'alreadyChecked',
        });
    });

    it('begins a habit added after its time the next day; done tonight, it is on time', async () => {
        now = new Date('2026-12-19T21:00:00.000Z');
        const auth = await signUp();
        const habit = await create(auth);
        expect(habit.status).toBe('tomorrow');

        const done = await call(auth, 'post', `/v1/habits/check/${habit.id}`);
        expect(done.body.data).toMatchObject({
            status: 'done',
            streak: { current: 1 },
        });
    });

    it("undoes today's check, and answers habits.notToday for yesterday's", async () => {
        const auth = await signUp();
        const habit = await create(auth);
        now = new Date('2026-12-18T07:00:00.000Z');
        expect(
            (await call(auth, 'post', `/v1/habits/check/${habit.id}`)).status,
        ).toBe(201);
        now = morning;

        const yesterday = await call(
            auth,
            'delete',
            `/v1/habits/check/${habit.id}`,
        );
        expect(yesterday.status).toBe(422);
        expect(yesterday.body).toMatchObject({
            module: 'habits',
            statusCodeKey: 'notToday',
        });

        await call(auth, 'post', `/v1/habits/check/${habit.id}`);
        const undone = await call(
            auth,
            'delete',
            `/v1/habits/check/${habit.id}`,
        );
        expect(undone.status).toBe(200);
        expect(undone.body.data.status).toBe('upcoming');
    });

    it("never lists, changes or checks another user's habits", async () => {
        const owner = await signUp();
        const other = await signUp();
        const habit = await create(owner);
        await create(other, { name: 'Walk' });

        const listed = await call(other, 'get', '/v1/habits/list');
        expect(listed.body.data.map((h: { name: string }) => h.name)).toEqual([
            'Walk',
        ]);
        for (const [method, path, body] of [
            ['get', `/v1/habits/history/${habit.id}`, undefined],
            ['put', `/v1/habits/update/${habit.id}`, { name: 'Mine' }],
            ['delete', `/v1/habits/delete/${habit.id}`, undefined],
            ['post', `/v1/habits/check/${habit.id}`, undefined],
            ['delete', `/v1/habits/check/${habit.id}`, undefined],
        ] as const) {
            const response = await call(other, method, path, body);
            expect(response.status).toBe(404);
        }
        const mine = await call(owner, 'get', '/v1/habits/list');
        expect(mine.body.data).toMatchObject([
            { id: habit.id, name: 'Quran', status: 'upcoming' },
        ]);
    });

    it('lists streak, week and slipping, and gives 365 days of history ending today', async () => {
        const auth = await signUp();
        const habit = await create(auth);
        await call(auth, 'post', `/v1/habits/check/${habit.id}`);

        const listed = await call(auth, 'get', '/v1/habits/list');
        expect(listed.status).toBe(200);
        const [item] = listed.body.data.map((h: unknown) =>
            HabitsSchema.parse(h),
        );
        expect(item).toMatchObject({
            status: 'done',
            streak: { current: 1, best: 1, consistency: 1 },
            slipping: false,
        });
        // Saturday 19 December in a Monday week: the 6th day.
        expect(item.week.map((day: { state: string }) => day.state)).toEqual([
            'none',
            'none',
            'none',
            'none',
            'none',
            'done',
            'ahead',
        ]);

        const history = await call(
            auth,
            'get',
            `/v1/habits/history/${habit.id}`,
        );
        expect(history.status).toBe(200);
        expect(history.body.data).toHaveLength(365);
        expect(history.body.data.at(-1)).toEqual({
            date: '2026-12-19',
            done: true,
            late: false,
            streakAtDate: 1,
            forgiven: false,
        });
        expect(
            (await call(auth, 'get', '/v1/habits/history/not-a-uuid')).status,
        ).toBe(422);
    });

    it('sets now.habit on Today inside an unchecked window, clears it after the check and sets it again after the undo', async () => {
        const reader = await signUp();
        const [hours, minutes] = ((await asr(reader)) as string)
            .split(':')
            .map(Number);
        // 20 minutes before Asr in Algiers (UTC+1): inside the before_asr window.
        now = new Date(Date.UTC(2026, 11, 19, hours - 1, minutes - 20));
        const auth = await signUp();
        const habit = await create(auth);

        const before = await call(auth, 'get', '/v1/today');
        expect(before.status).toBe(200);
        expect(before.body.data.now.habit).toMatchObject({
            id: habit.id,
            status: 'now',
        });
        expect(before.body.data.habits).toHaveLength(1);

        await call(auth, 'post', `/v1/habits/check/${habit.id}`);
        const after = await call(auth, 'get', '/v1/today');
        expect(after.body.data.now.habit).toBeNull();
        expect(after.body.data.habits[0].status).toBe('done');

        await call(auth, 'delete', `/v1/habits/check/${habit.id}`);
        const undone = await call(auth, 'get', '/v1/today');
        expect(undone.body.data.now.habit).toMatchObject({ id: habit.id });
    });
});
