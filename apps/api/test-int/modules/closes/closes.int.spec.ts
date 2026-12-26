import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { DatabaseService } from '@common/database/services/database.service';
import { ClosesSchema } from '@modules/closes/dtos/closes.dto';
import { ClosesPreviewResponseSchema } from '@modules/closes/dtos/response/closes.preview.response.dto';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('Daily Close: /v1/closes (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    // Saturday 19 December 2026 in Algiers (UTC+1): Isha is near 18:40 local, the next Isha near 18:41.
    const evening = new Date('2026-12-19T20:00:00.000Z');
    let now = evening;
    const server = () => app.getHttpServer();
    const password = 'correct-horse-battery';
    const emails = new Map<string, string>();
    const signUp = async () => {
        const email = `${randomUUID()}@example.com`;
        const response = await request(server())
            .post('/v1/auth/register')
            .send({ email, password, displayName: 'Close', client: 'mobile' });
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
    /** The user's habits had begun before the day closed here; other test files share the database. */
    const backdateHabits = (auth: string) =>
        app
            .get(DatabaseService)
            .client.execute(
                sql`update habits set starts_on = '2026-12-01' where user_id = (select id from users where email = ${emails.get(auth)})`,
            );
    const preview = (auth: string, date = '2026-12-19') =>
        request(server())
            .get(`/v1/closes/preview/${date}`)
            .set('Authorization', auth);
    const close = (auth: string, body: object) =>
        request(server())
            .post('/v1/closes/create')
            .set('Authorization', auth)
            .send(body);
    const undo = (auth: string, id: string) =>
        request(server())
            .post(`/v1/closes/undo/${id}`)
            .set('Authorization', auth);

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
        now = evening;
    });

    it('answers 401 without a token', async () => {
        expect(
            (await request(server()).get('/v1/closes/preview/2026-12-19'))
                .status,
        ).toBe(401);
        expect((await request(server()).post('/v1/closes/create')).status).toBe(
            401,
        );
    });

    it('previews the day: its prayers and sessions, the unfinished task and the habit streak', async () => {
        const auth = await signUp();
        const area = (await post(auth, '/v1/areas/create', { name: 'Work' }))
            .id as string;
        const task = (
            await post(auth, '/v1/tasks/create', {
                title: 'Draft the report',
                areaId: area,
                thisWeek: true,
            })
        ).id as string;
        // Arrange mode, all nine points on Work: every focus block of tomorrow is Work's, the goal task its next task.
        await post(auth, '/v1/plans/create', {
            weekStart: '2026-12-14',
            goalText: 'Ship the first version',
            goalTaskIds: [task],
            newGoalTasks: [],
            points: [{ areaId: area, points: 9 }],
            newAreas: [],
            scheduleMode: 'arrange',
        });
        await post(auth, '/v1/sessions/create', {
            areaId: area,
            taskId: task,
            date: '2026-12-19',
            startMinute: 600,
            minutes: 90,
        });
        const habit = (
            await post(auth, '/v1/habits/create', {
                name: 'Quran',
                block: 'after_isha',
                minutes: 30,
            })
        ).id as string;
        await backdateHabits(auth);
        await post(auth, `/v1/habits/check/${habit}`, {});

        const response = await preview(auth);

        expect(response.status).toBe(200);
        const data = ClosesPreviewResponseSchema.parse(response.body.data);
        expect(data).toMatchObject({
            date: '2026-12-19',
            sessionCount: 1,
            minutes: 90,
            unfinishedTasks: [{ id: task }],
            streak: { habitId: habit, habitName: 'Quran', days: 1 },
            close: null,
        });
        expect(data.habits.map(item => [item.id, item.status])).toEqual([
            [habit, 'late'],
        ]);
        expect(data.sessions).toEqual([
            { areaId: area, startMinute: 600, minutes: 90 },
        ]);
        expect(data.prayers.map(({ name }) => name)).toEqual([
            'fajr',
            'dhuhr',
            'asr',
            'maghrib',
            'isha',
        ]);
        expect(data.tomorrow).toMatchObject({
            areaId: area,
            task: { id: task },
        });
    });

    it('closes once per day (409), can close again after undo, and the preview shows the close', async () => {
        const auth = await signUp();

        const first = await close(auth, {
            date: '2026-12-19',
            mode: 'share',
            note: 'A calm day',
        });
        expect(first.status).toBe(201);
        const created = ClosesSchema.parse(first.body.data);
        expect(created).toMatchObject({ mode: 'share', note: 'A calm day' });
        expect((await preview(auth)).body.data.close).toEqual(created);

        const again = await close(auth, { date: '2026-12-19', mode: 'quiet' });
        expect(again.status).toBe(409);
        expect(again.body).toMatchObject({
            module: 'closes',
            statusCodeKey: 'alreadyClosed',
        });

        expect((await undo(auth, created.id)).status).toBe(204);
        expect(
            (await close(auth, { date: '2026-12-19', mode: 'quiet' })).status,
        ).toBe(201);
    });

    it("refuses before Isha, stays open the next morning, and locks at the next day's Isha", async () => {
        const auth = await signUp();
        now = new Date('2026-12-19T12:00:00.000Z');
        const early = await preview(auth);
        expect(early.status).toBe(422);
        expect(early.body.statusCodeKey).toBe('tooEarly');

        now = evening;
        const habit = await post(auth, '/v1/habits/create', {
            name: 'Quran',
            block: 'after_isha',
            minutes: 30,
        });
        // Added once its time was over: it begins the next day.
        expect((await preview(auth)).body.data.habits).toEqual([]);
        await backdateHabits(auth);
        const created = await post(auth, '/v1/closes/create', {
            date: '2026-12-19',
            mode: 'quiet',
        });

        // The next morning the day is still open: its close can be undone and made again.
        now = new Date('2026-12-20T09:00:00.000Z');
        const morning = await signIn(auth);
        expect((await undo(morning, created.id as string)).status).toBe(204);
        await post(
            morning,
            `/v1/habits/check/${habit.id as string}?date=2026-12-19`,
            {},
        );
        expect((await preview(morning)).body.data.habits).toMatchObject([
            { status: 'late', streak: { current: 1 } },
        ]);
        const again = await post(morning, '/v1/closes/create', {
            date: '2026-12-19',
            mode: 'share',
        });

        now = new Date(again.locksAt as string);
        const fresh = await signIn(auth);
        const late = await undo(fresh, again.id as string);
        expect(late.status).toBe(409);
        expect(late.body).toMatchObject({
            module: 'closes',
            statusCodeKey: 'locked',
        });
        expect((await preview(fresh)).body.statusCodeKey).toBe('locked');
    });

    it('refuses invalid input with 422 request.validation', async () => {
        const auth = await signUp();
        const bodies = [
            { date: '2026-02-30', mode: 'quiet' },
            { date: '2026-12-19', mode: 'loud' },
            { date: '2026-12-19', mode: 'quiet', note: 'x'.repeat(281) },
            { date: '2026-12-19', mode: 'quiet', extra: true },
        ];
        for (const body of bodies) {
            const response = await close(auth, body);
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
        expect((await preview(auth, 'not-a-date')).status).toBe(422);
        expect((await undo(auth, 'not-a-uuid')).status).toBe(422);
    });

    it("never shows or undoes another user's close", async () => {
        const owner = await signUp();
        const other = await signUp();
        const area = (await post(owner, '/v1/areas/create', { name: 'Work' }))
            .id as string;
        await post(owner, '/v1/sessions/create', {
            areaId: area,
            date: '2026-12-19',
            startMinute: 600,
            minutes: 90,
        });
        await post(owner, '/v1/habits/create', {
            name: 'Quran',
            block: 'after_isha',
            minutes: 30,
        });
        const created = await post(owner, '/v1/closes/create', {
            date: '2026-12-19',
            mode: 'quiet',
        });

        expect((await preview(other)).body.data).toMatchObject({
            sessionCount: 0,
            minutes: 0,
            sessions: [],
            habits: [],
            unfinishedTasks: [],
            streak: null,
            close: null,
        });
        const response = await undo(other, created.id as string);
        expect(response.status).toBe(404);
        expect(response.body.statusCodeKey).toBe('notFound');
        expect((await preview(owner)).body.data.close).toMatchObject({
            id: created.id,
        });
    });
});
