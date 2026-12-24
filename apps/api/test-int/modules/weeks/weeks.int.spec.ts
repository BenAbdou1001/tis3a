import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { WeeksSchema } from '@modules/weeks/dtos/weeks.dto';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/weeks/get/:weekStart (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    // Wednesday 16 December 2026, 10:00 in Algiers (UTC+1): the week runs Monday 14th to Sunday 20th.
    let now = new Date('2026-12-16T09:00:00.000Z');
    const server = () => app.getHttpServer();
    const password = 'correct-horse-battery';
    const emails = new Map<string, string>();
    const signUp = async () => {
        const email = `${randomUUID()}@example.com`;
        const response = await request(server())
            .post('/v1/auth/register')
            .send({ email, password, displayName: 'Week', client: 'mobile' });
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
        emails.set(auth, email);

        return auth;
    };
    /** A fresh token under the current clock (an access token lasts 15 minutes). */
    const signIn = async (auth: string) => {
        const response = await request(server())
            .post('/v1/auth/login')
            .send({ email: emails.get(auth), password, client: 'mobile' });
        expect(response.status).toBe(200);

        return `Bearer ${response.body.data.tokens.accessToken as string}`;
    };
    const post = async (auth: string, path: string, body: object) => {
        const response = await request(server())
            .post(path)
            .set('Authorization', auth)
            .send(body);
        expect(response.status).toBeLessThan(300);

        return response.body.data;
    };
    const week = (auth: string, weekStart: string) =>
        request(server())
            .get(`/v1/weeks/get/${weekStart}`)
            .set('Authorization', auth);
    /** A user with a this-week plan (Work 6, Study 3, one goal task in Work), a Study task and a Work session on Monday. */
    const planned = async () => {
        const auth = await signUp();
        const work = (await post(auth, '/v1/areas/create', { name: 'Work' }))
            .id as string;
        const study = (await post(auth, '/v1/areas/create', { name: 'Study' }))
            .id as string;
        await post(auth, '/v1/tasks/create', {
            title: 'Read a chapter',
            areaId: study,
            thisWeek: true,
        });
        await post(auth, '/v1/plans/create', {
            weekStart: '2026-12-14',
            goalText: 'Ship the first version',
            goalTaskIds: [],
            newGoalTasks: ['The goal task'],
            points: [
                { areaId: work, points: 6 },
                { areaId: study, points: 3 },
            ],
            newAreas: [],
            scheduleMode: 'arrange',
        });
        await post(auth, '/v1/sessions/create', {
            areaId: work,
            date: '2026-12-14',
            startMinute: 480,
            minutes: 90,
        });

        return { auth, work, study };
    };

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = readDatabaseUrl();
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';
        const { AppModule } = await import('@app/app.module');
        const { ClockService } =
            await import('@common/clock/services/clock.service');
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
    }, 60_000);

    afterAll(async () => {
        await app?.close();
    });

    beforeEach(() => {
        now = new Date('2026-12-16T09:00:00.000Z');
    });

    it('answers 401 without a token', async () => {
        expect(
            (await request(server()).get('/v1/weeks/get/2026-12-14')).status,
        ).toBe(401);
    });

    it('answers 422 users.settingsIncomplete without a saved location', async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password,
                displayName: 'Week',
                client: 'mobile',
            });
        const auth = `Bearer ${response.body.data.tokens.accessToken as string}`;

        const weekResponse = await week(auth, '2026-12-14');

        expect(weekResponse.status).toBe(422);
        expect(weekResponse.body).toMatchObject({
            module: 'users',
            statusCodeKey: 'settingsIncomplete',
        });
    });

    it.each([
        ['2026-13-01', 'request', 'validation'],
        ['2026-12-15', 'plans', 'weekInvalid'],
        ['2026-12-28', 'plans', 'weekInvalid'],
    ])('refuses %s with 422 %s.%s', async (weekStart, module, key) => {
        const response = await week(await signUp(), weekStart);

        expect(response.status).toBe(422);
        expect(response.body).toMatchObject({ module, statusCodeKey: key });
    });

    it('returns the current week: summary, plan areas with tasks, days and grid range', async () => {
        const { auth, work, study } = await planned();

        const response = await week(auth, '2026-12-14');

        expect(response.status).toBe(200);
        const data = response.body.data;
        // Contract: the real response parses with the wire schema.
        expect(() => WeeksSchema.parse(data)).not.toThrow();
        expect(data).toMatchObject({
            weekStart: '2026-12-14',
            isCurrent: true,
            isPast: false,
            plan: { goalText: 'Ship the first version' },
            targetMinutes: 1140,
            loggedMinutes: 90,
            sessionsCount: 1,
            // Monday has a session; Tuesday and today (Wednesday) have none; the four days ahead never count.
            activeDays: 1,
            elapsedDays: 3,
            gridRange: { endMinute: 1440 },
        });
        expect(data.gridRange.startMinute % 60).toBe(0);
        expect(data.areas).toEqual([
            expect.objectContaining({
                areaId: work,
                points: 6,
                plannedMinutes: 750,
                loggedMinutes: 90,
                expanded: true,
                tasks: [expect.objectContaining({ title: 'The goal task' })],
            }),
            expect.objectContaining({
                areaId: study,
                points: 3,
                plannedMinutes: 390,
                loggedMinutes: 0,
                expanded: false,
                tasks: [
                    expect.objectContaining({
                        title: 'Read a chapter',
                        state: 'pending',
                    }),
                ],
            }),
        ]);
        expect(data.days).toHaveLength(7);
        expect(data.days[0].prayers).toHaveLength(5);
        expect(data.days[0].sessions).toHaveLength(1);
        expect(
            data.days
                .slice(1)
                .every((d: { sessions: [] }) => !d.sessions.length),
        ).toBe(true);
    });

    it('returns a past week read-only with all seven days elapsed', async () => {
        const { auth } = await planned();
        now = new Date('2026-12-23T09:00:00.000Z');

        const response = await week(await signIn(auth), '2026-12-14');

        expect(response.status).toBe(200);
        expect(response.body.data).toMatchObject({
            isCurrent: false,
            isPast: true,
            loggedMinutes: 90,
            activeDays: 1,
            elapsedDays: 7,
        });
    });

    it('returns next week with plan null, no sessions, and creates nothing', async () => {
        const { auth } = await planned();

        const response = await week(auth, '2026-12-21');

        expect(response.status).toBe(200);
        expect(response.body.data).toMatchObject({
            isCurrent: false,
            isPast: false,
            plan: null,
            areas: [],
            loggedMinutes: 0,
            sessionsCount: 0,
            activeDays: 0,
            elapsedDays: 0,
        });
        const next = await request(server())
            .get('/v1/plans/get/2026-12-21')
            .set('Authorization', auth);
        expect(next.body.data).toBeNull();
    });

    it('lists areas outside the plan with work or tasks done this week, and without a plan', async () => {
        const { auth, work, study } = await planned();
        const health = (
            await post(auth, '/v1/areas/create', { name: 'Health' })
        ).id as string;
        const walk = await post(auth, '/v1/tasks/create', {
            title: 'Walk 5 km',
            areaId: health,
        });
        await post(auth, '/v1/tasks/create', {
            title: 'Stretch',
            areaId: health,
        });
        const done = await request(server())
            .put(`/v1/tasks/update/${walk.id as string}`)
            .set('Authorization', auth)
            .send({ done: true });
        expect(done.status).toBe(200);

        const { body } = await week(auth, '2026-12-14');

        expect(() => WeeksSchema.parse(body.data)).not.toThrow();
        expect(
            body.data.areas.map((a: { areaId: string }) => a.areaId),
        ).toEqual([work, study, health]);
        expect(body.data.areas[2]).toMatchObject({
            points: 0,
            plannedMinutes: 0,
            expanded: false,
            tasks: [
                { title: 'Walk 5 km', state: 'done' },
                { title: 'Stretch', state: 'parked' },
            ],
        });

        const unplanned = await signUp();
        const home = (
            await post(unplanned, '/v1/areas/create', { name: 'Home' })
        ).id as string;
        const fix = await post(unplanned, '/v1/tasks/create', {
            title: 'Fix the door',
            areaId: home,
        });
        await request(server())
            .put(`/v1/tasks/update/${fix.id as string}`)
            .set('Authorization', unplanned)
            .send({ done: true });

        const noPlan = await week(unplanned, '2026-12-14');

        expect(noPlan.body.data).toMatchObject({
            plan: null,
            areas: [
                {
                    areaId: home,
                    points: 0,
                    tasks: [{ title: 'Fix the door', state: 'done' }],
                },
            ],
        });
    });

    it("never returns another user's plan, sessions or tasks", async () => {
        await planned();
        const other = await signUp();

        const response = await week(other, '2026-12-14');

        expect(response.status).toBe(200);
        expect(response.body.data).toMatchObject({
            plan: null,
            areas: [],
            loggedMinutes: 0,
            sessionsCount: 0,
        });
        expect(
            response.body.data.days.every(
                (d: { sessions: [] }) => !d.sessions.length,
            ),
        ).toBe(true);
    });
});
