import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { InsightsSchema } from '@modules/insights/dtos/insights.dto';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/insights/get (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    // Wednesday 16 December 2026, 10:00 in Algiers (UTC+1): the week runs Monday 14th to Sunday 20th.
    const now = new Date('2026-12-16T09:00:00.000Z');
    const server = () => app.getHttpServer();
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Insights',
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
    const post = async (auth: string, path: string, body: object = {}) => {
        const response = await request(server())
            .post(path)
            .set('Authorization', auth)
            .send(body);
        expect(response.status).toBeLessThan(300);

        return response.body.data;
    };
    const insights = (auth: string, from: string, to: string) =>
        request(server())
            .get(`/v1/insights/get?from=${from}&to=${to}`)
            .set('Authorization', auth);
    /** This week's plan (Work 6, Study 3), three Work sessions and a habit checked off today. */
    const recorded = async () => {
        const auth = await signUp();
        const work = (await post(auth, '/v1/areas/create', { name: 'Work' }))
            .id as string;
        const study = (await post(auth, '/v1/areas/create', { name: 'Study' }))
            .id as string;
        await post(auth, '/v1/plans/create', {
            weekStart: '2026-12-14',
            goalText: 'Ship the first version',
            goalTaskIds: [],
            newGoalTasks: [],
            points: [
                { areaId: work, points: 6 },
                { areaId: study, points: 3 },
            ],
            newAreas: [],
            scheduleMode: 'arrange',
        });
        for (const [date, startMinute, minutes] of [
            ['2026-12-14', 480, 90],
            ['2026-12-15', 480, 60],
            // Starts 12:00, before Dhuhr (≈ 12:50 in Algiers), and runs past it.
            ['2026-12-15', 720, 120],
        ] as const) {
            await post(auth, '/v1/sessions/create', {
                areaId: work,
                date,
                startMinute,
                minutes,
            });
        }
        const habit = await post(auth, '/v1/habits/create', {
            name: 'Quran',
            block: 'before_fajr',
            minutes: 30,
        });
        await post(auth, `/v1/habits/check/${habit.id as string}`);

        return { auth, work, study, habitId: habit.id as string };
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

    it('answers 401 without a token', async () => {
        expect(
            (
                await request(server()).get(
                    '/v1/insights/get?from=2026-12-14&to=2026-12-20',
                )
            ).status,
        ).toBe(401);
    });

    it.each([
        ['2026-12-20', '2026-12-14', 'request', 'validation'],
        ['2026-13-01', '2026-12-14', 'request', 'validation'],
        ['2026-01-01', '2027-01-02', 'insights', 'rangeTooLong'],
    ])('refuses %s to %s with 422 %s.%s', async (from, to, module, key) => {
        const response = await insights(await signUp(), from, to);

        expect(response.status).toBe(422);
        expect(response.body).toMatchObject({ module, statusCodeKey: key });
    });

    it('accepts a 366-day range', async () => {
        const response = await insights(
            await signUp(),
            '2026-01-01',
            '2027-01-01',
        );

        expect(response.status).toBe(200);
        expect(response.body.data.barUnit).toBe('week');
    });

    it("returns this week's figures, planned vs logged, periods, bars, habits and observations", async () => {
        const { auth, work, study, habitId } = await recorded();

        const response = await insights(auth, '2026-12-14', '2026-12-20');

        expect(response.status).toBe(200);
        const data = response.body.data;
        expect(() => InsightsSchema.parse(data)).not.toThrow();
        expect(data).toMatchObject({
            from: '2026-12-14',
            to: '2026-12-20',
            focus: {
                minutes: 270,
                sessions: 3,
                activeDays: 2,
                averageMinutes: 90,
            },
            // The previous week starts before the first plan.
            previous: null,
            // Mon–Wed: a seventh of 750 and 390 minutes per day.
            areas: [
                { areaId: work, plannedMinutes: 321, loggedMinutes: 270 },
                { areaId: study, plannedMinutes: 167, loggedMinutes: 0 },
            ],
            barUnit: 'day',
            // `createdAt` comes from the database clock, not the fixed one, so rates are covered by the unit specs.
            habits: [{ habitId }],
        });
        expect(data.bars).toHaveLength(7);
        expect(data.bars.slice(0, 3)).toEqual([
            { start: '2026-12-14', minutes: 90 },
            { start: '2026-12-15', minutes: 180 },
            { start: '2026-12-16', minutes: 0 },
        ]);
        const fajrDhuhr = data.periods.find(
            (p: { period: string }) => p.period === 'fajrDhuhr',
        );
        const dhuhrAsr = data.periods.find(
            (p: { period: string }) => p.period === 'dhuhrAsr',
        );
        // The 12:00 session splits at Dhuhr and counts once, in fajrDhuhr.
        expect(fajrDhuhr.sessions).toBe(3);
        expect(dhuhrAsr.sessions).toBe(0);
        expect(dhuhrAsr.minutes).toBeGreaterThan(0);
        expect(fajrDhuhr.minutes + dhuhrAsr.minutes).toBe(270);
        expect(data.observations[0]).toMatchObject({
            key: 'periodShare',
            params: { period: 'fajrDhuhr', totalMinutes: 270, sessions: 3 },
        });
    });

    it('gives the tasks of an area, the longest day and the goal of a week reviewed as achieved', async () => {
        const { auth, work, study, habitId } = await recorded();
        const task = (
            await post(auth, '/v1/tasks/create', {
                title: 'Landing page',
                areaId: work,
            })
        ).id as string;
        await post(auth, '/v1/sessions/create', {
            areaId: work,
            taskId: task,
            date: '2026-12-16',
            startMinute: 400,
            minutes: 120,
        });
        const completed = await request(server())
            .post('/v1/reviews/complete/2026-12-14')
            .set('Authorization', auth)
            .send({
                verdict: 'achieved',
                carryTaskIds: [],
                nextPlan: {
                    weekStart: '2026-12-21',
                    goalText: 'Ship the second version',
                    goalTaskIds: [],
                    newGoalTasks: [],
                    points: [
                        { areaId: work, points: 5 },
                        { areaId: study, points: 4 },
                    ],
                    newAreas: [],
                    scheduleMode: 'arrange',
                },
            });
        expect(completed.status).toBe(201);

        const response = await insights(auth, '2026-12-14', '2026-12-20');

        expect(response.status).toBe(200);
        const data = InsightsSchema.parse(response.body.data);
        expect(data.areas[0]).toMatchObject({
            areaId: work,
            minutes: 390,
            previousMinutes: null,
            topPeriod: 'fajrDhuhr',
            tasks: [
                {
                    taskId: task,
                    title: 'Landing page',
                    done: false,
                    minutes: 120,
                },
            ],
        });
        expect(data.days.map(day => [day.date, day.minutes])).toEqual([
            ['2026-12-15', 180],
            ['2026-12-16', 120],
            ['2026-12-14', 90],
        ]);
        expect(data.days[1].habitIds).toEqual([habitId]);
        expect(data.goals).toEqual([
            {
                weekStart: '2026-12-14',
                goalText: 'Ship the first version',
                verdict: 'achieved',
                tasks: [],
            },
        ]);
    });

    it("keeps an archived area's time and name, in Insights and the session list", async () => {
        const { auth, work } = await recorded();
        const archived = await request(server())
            .post(`/v1/areas/archive/${work}`)
            .set('Authorization', auth);
        expect(archived.status).toBe(204);

        const response = await insights(auth, '2026-12-14', '2026-12-20');

        expect(response.status).toBe(200);
        expect(response.body.data.focus.minutes).toBe(270);
        expect(response.body.data.areas).toContainEqual(
            expect.objectContaining({
                areaId: work,
                name: 'Work',
                loggedMinutes: 270,
            }),
        );
        const sessions = await request(server())
            .get('/v1/sessions/list?from=2026-12-14&to=2026-12-20')
            .set('Authorization', auth);
        expect(sessions.status).toBe(200);
        expect(
            sessions.body.data.map((s: { areaName: string }) => s.areaName),
        ).toEqual(['Work', 'Work', 'Work']);
    });

    it("never returns another user's sessions, plans or habits", async () => {
        await recorded();
        const other = await signUp();

        const response = await insights(other, '2026-12-14', '2026-12-20');

        expect(response.status).toBe(200);
        expect(response.body.data).toMatchObject({
            focus: { minutes: 0, sessions: 0, activeDays: 0 },
            previous: null,
            areas: [],
            habits: [],
            observations: [],
        });
    });
});
