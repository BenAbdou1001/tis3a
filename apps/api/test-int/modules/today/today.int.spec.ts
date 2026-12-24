import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { TodaySchema } from '@modules/today/dtos/today.dto';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/today (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    // Wednesday 16 December 2026, 10:00 in Algiers (UTC+1), inside after_fajr: the week runs Monday 14th to Sunday 20th.
    let now = new Date('2026-12-16T09:00:00.000Z');
    const server = () => app.getHttpServer();
    const algiers = {
        lat: 36.7,
        lng: 3.0,
        timezone: 'Africa/Algiers',
        city: 'Algiers',
        countryCode: 'DZ',
    };
    const signUp = async (located = true) => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Today',
                client: 'mobile',
            });
        expect(response.status).toBe(201);
        const auth = `Bearer ${response.body.data.tokens.accessToken as string}`;
        if (located) {
            const put = await request(server())
                .put('/v1/me/settings')
                .set('Authorization', auth)
                .send({ location: algiers });
            expect(put.status).toBe(200);
        }

        return auth;
    };
    const post = async (auth: string, path: string, body: object) => {
        const response = await request(server())
            .post(path)
            .set('Authorization', auth)
            .send(body);
        expect(response.status).toBeLessThan(300);

        return response.body.data;
    };
    const area = async (auth: string, name: string) =>
        (await post(auth, '/v1/areas/create', { name })).id as string;
    const plan = (
        auth: string,
        points: { areaId: string; points: number }[],
        scheduleMode: 'arrange' | 'own',
        newGoalTasks: string[] = [],
    ) =>
        post(auth, '/v1/plans/create', {
            weekStart: '2026-12-14',
            goalText: 'Ship the first version',
            goalTaskIds: [],
            newGoalTasks,
            points,
            newAreas: [],
            scheduleMode,
        });
    const log = (
        auth: string,
        areaId: string,
        date: string,
        startMinute: number,
        minutes: number,
    ) =>
        post(auth, '/v1/sessions/create', {
            areaId,
            date,
            startMinute,
            minutes,
        });
    const today = (auth: string) =>
        request(server()).get('/v1/today').set('Authorization', auth);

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
        expect((await request(server()).get('/v1/today')).status).toBe(401);
    });

    it('answers 422 users.settingsIncomplete without a saved location', async () => {
        const response = await today(await signUp(false));

        expect(response.status).toBe(422);
        expect(response.body).toMatchObject({
            module: 'users',
            statusCodeKey: 'settingsIncomplete',
        });
    });

    it('returns every field Today renders, with plan null without a plan this week', async () => {
        const response = await today(await signUp());

        expect(response.status).toBe(200);
        const data = response.body.data;
        expect(() => TodaySchema.parse(data)).not.toThrow();
        expect(Object.keys(data).sort()).toEqual(
            [
                'date',
                'serverNow',
                'prayers',
                'blocks',
                'now',
                'timer',
                'plan',
                'sessionsToday',
                'recommendation',
                'habits',
            ].sort(),
        );
        expect(data).toMatchObject({
            date: '2026-12-16',
            serverNow: now.toISOString(),
            now: { kind: 'block', block: 'after_fajr', nextPrayer: 'dhuhr' },
            timer: null,
            plan: null,
            sessionsToday: [],
            recommendation: null,
        });
        expect(data.prayers).toHaveLength(5);
        expect(data.blocks).toHaveLength(10);
        expect(
            data.blocks.every(
                (block: { areaId: string | null }) => block.areaId === null,
            ),
        ).toBe(true);
    });

    it('recommends the goal task before an older non-goal task of the block area (arrange)', async () => {
        const auth = await signUp();
        const work = await area(auth, 'Work');
        const older = await post(auth, '/v1/tasks/create', {
            title: 'Older open task',
            areaId: work,
            thisWeek: true,
        });
        now = new Date('2026-12-16T09:00:05.000Z');
        await plan(auth, [{ areaId: work, points: 9 }], 'arrange', [
            'The goal task',
        ]);

        const { body } = await today(auth);

        // Contract: the real response parses with the wire schema.
        expect(() => TodaySchema.parse(body.data)).not.toThrow();
        expect(body.data.recommendation).toMatchObject({
            mode: 'arrange',
            areaId: work,
            task: { title: 'The goal task', isGoal: true },
            reason: { areaId: work, points: 9 },
        });
        expect(body.data.recommendation.task.id).not.toBe(older.id);
        expect(
            body.data.blocks.find(
                (block: { name: string }) => block.name === 'after_fajr',
            ).areaId,
        ).toBe(work);
        expect(body.data.plan).toMatchObject({
            goalText: 'Ship the first version',
            weekMinutes: 0,
            targetMinutes: 1140,
        });
    });

    it('orders own-mode areas by minutes left this week', async () => {
        const auth = await signUp();
        const work = await area(auth, 'Work');
        const study = await area(auth, 'Study');
        await plan(
            auth,
            [
                { areaId: work, points: 5 },
                { areaId: study, points: 4 },
            ],
            'own',
        );
        // Work plans 630 min, Study 510: 240 logged on Work leaves it behind Study.
        await log(auth, work, '2026-12-14', 600, 240);

        const { body } = await today(auth);

        expect(body.data.recommendation).toEqual({
            mode: 'own',
            areas: [
                { areaId: study, points: 4, minutesLeft: 510 },
                { areaId: work, points: 5, minutesLeft: 390 },
            ],
        });
    });

    it('returns no recommendation in a prayer gap', async () => {
        const first = await today(await signUp());
        const dhuhr = first.body.data.prayers.find(
            (prayer: { name: string }) => prayer.name === 'dhuhr',
        ).at as string;
        // Signed up after moving the clock, so the access token is still valid.
        now = new Date(Date.parse(dhuhr) + 5 * 60_000);
        const auth = await signUp();
        const work = await area(auth, 'Work');
        await plan(auth, [{ areaId: work, points: 9 }], 'arrange');

        const { body } = await today(auth);

        expect(body.data.now).toMatchObject({
            kind: 'prayer',
            prayer: 'dhuhr',
        });
        expect(body.data.recommendation).toBeNull();
    });

    // A6.3 TR-06, owner decision: repeated loads are shared (33 down to 16); each module still reads its own tables.
    // 14 now: one more for the blocks divided today, three less without the goal tasks.
    it('runs at most 14 queries uncached and none cached for a full Today: plan, session, task and habit', async () => {
        const auth = await signUp();
        const work = await area(auth, 'Work');
        await plan(auth, [{ areaId: work, points: 9 }], 'arrange', [
            'The goal task',
        ]);
        await log(auth, work, '2026-12-15', 600, 30);
        await post(auth, '/v1/habits/create', {
            name: 'Quran',
            block: 'before_asr',
            minutes: 60,
        });

        // The write above cleared the cache: this read builds the snapshot from the database.
        const query = vi.spyOn(Client.prototype, 'query');
        try {
            expect((await today(auth)).status).toBe(200);
            const uncached = query.mock.calls.length;
            query.mockClear();
            expect((await today(auth)).status).toBe(200);

            expect(uncached).toBeLessThanOrEqual(14);
            expect(query.mock.calls.length).toBe(0);
        } finally {
            query.mockRestore();
        }
    });

    it('is fresh right after any write of the user, inside the 30 s cache', async () => {
        const auth = await signUp();
        const work = await area(auth, 'Work');
        expect((await today(auth)).body.data.plan).toBeNull();

        await plan(auth, [{ areaId: work, points: 9 }], 'arrange');
        expect((await today(auth)).body.data.plan).not.toBeNull();

        await log(auth, work, '2026-12-16', 480, 45);
        const afterLog = (await today(auth)).body.data;
        expect(afterLog.sessionsToday).toHaveLength(1);
        expect(afterLog.plan).toMatchObject({
            weekMinutes: 45,
            todayMinutes: 45,
            todayByArea: [{ areaId: work, minutes: 45 }],
        });

        await post(auth, '/v1/sessions/timer/start', { areaId: work });
        expect((await today(auth)).body.data.timer).toMatchObject({
            areaId: work,
        });
    });

    it('never returns, nor clears the cache of, another user', async () => {
        const alice = await signUp();
        const bob = await signUp();
        const work = await area(alice, 'Work');
        await plan(alice, [{ areaId: work, points: 9 }], 'arrange');
        await log(alice, work, '2026-12-16', 480, 45);

        const bobToday = (await today(bob)).body.data;
        expect(bobToday.plan).toBeNull();
        expect(bobToday.sessionsToday).toEqual([]);
        expect(bobToday.recommendation).toBeNull();

        const aliceBefore = (await today(alice)).body.data;
        await area(bob, 'Bob area');
        const aliceAfter = (await today(alice)).body.data;
        expect(aliceAfter).toEqual(aliceBefore);
        expect(aliceAfter.sessionsToday).toHaveLength(1);
    });
});
