import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { ReviewsSchema } from '@modules/reviews/dtos/reviews.dto';
import { WeeksRecapSchema } from '@modules/weeks/dtos/weeks.recap.dto';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('Wrap-up: /v1/weeks/recap and /v1/reviews/complete (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    // Sunday 20 December 2026, 19:00 in Algiers (UTC+1): the last day of the week of Monday the 14th.
    const now = new Date('2026-12-20T18:00:00.000Z');
    const server = () => app.getHttpServer();
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Wrap',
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
    const post = async (auth: string, path: string, body: object) => {
        const response = await request(server())
            .post(path)
            .set('Authorization', auth)
            .send(body);
        expect(response.status).toBeLessThan(300);

        return response.body.data;
    };
    const recap = (auth: string, weekStart = '2026-12-14') =>
        request(server())
            .get(`/v1/weeks/recap/${weekStart}`)
            .set('Authorization', auth);
    const share = (auth: string) =>
        request(server())
            .post('/v1/weeks/share/2026-12-14')
            .set('Authorization', auth)
            .send({ format: 'post' });
    const complete = (auth: string, body: object, weekStart = '2026-12-14') =>
        request(server())
            .post(`/v1/reviews/complete/${weekStart}`)
            .set('Authorization', auth)
            .send(body);
    const tasks = async (auth: string) => {
        const response = await request(server())
            .get('/v1/tasks/list')
            .set('Authorization', auth);
        expect(response.status).toBe(200);

        return response.body.data as {
            id: string;
            areaId: string;
            thisWeek: boolean;
            isGoal: boolean;
        }[];
    };
    const plan = async (auth: string, weekStart = '2026-12-14') =>
        (
            await request(server())
                .get(`/v1/plans/get/${weekStart}`)
                .set('Authorization', auth)
        ).body.data;
    /** This week: Work 6, Study 3, a Work goal task; two open Study tasks this week and one outside the week. */
    const planned = async () => {
        const auth = await signUp();
        const work = (await post(auth, '/v1/areas/create', { name: 'Work' }))
            .id as string;
        const study = (await post(auth, '/v1/areas/create', { name: 'Study' }))
            .id as string;
        const keep = (
            await post(auth, '/v1/tasks/create', {
                title: 'Read a chapter',
                areaId: study,
                thisWeek: true,
            })
        ).id as string;
        const drop = (
            await post(auth, '/v1/tasks/create', {
                title: 'Write notes',
                areaId: study,
                thisWeek: true,
            })
        ).id as string;
        const later = (
            await post(auth, '/v1/tasks/create', {
                title: 'Someday',
                areaId: study,
            })
        ).id as string;
        const created = await post(auth, '/v1/plans/create', {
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
        const goal = created.goalTasks[0].id as string;

        return { auth, work, study, keep, drop, later, goal };
    };
    const nextPlan = (work: string, study: string, workPoints = 5) => ({
        weekStart: '2026-12-21',
        goalText: 'Ship the second version',
        goalTaskIds: [],
        newGoalTasks: [],
        points: [
            { areaId: work, points: workPoints },
            { areaId: study, points: 4 },
        ],
        newAreas: [],
        scheduleMode: 'own',
    });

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
            (await request(server()).get('/v1/weeks/recap/2026-12-14')).status,
        ).toBe(401);
        expect(
            (await request(server()).post('/v1/reviews/complete/2026-12-14'))
                .status,
        ).toBe(401);
    });

    it('recaps a week without logged time: the plan, seven quiet days, no best time and no habit', async () => {
        const { auth, work, study, keep, drop, goal } = await planned();

        const response = await recap(auth);

        expect(response.status).toBe(200);
        const data = WeeksRecapSchema.parse(response.body.data);
        expect(
            data.areas.map(({ areaId, points, loggedMinutes }) => [
                areaId,
                points,
                loggedMinutes,
            ]),
        ).toEqual([
            [work, 6, 0],
            [study, 3, 0],
        ]);
        expect(data.days).toHaveLength(7);
        expect(data.days[0]).toEqual({
            date: '2026-12-14',
            note: null,
            areas: [],
        });
        expect(data).toMatchObject({ best: null, habit: null });
        expect(data.goal).toEqual({
            goalText: 'Ship the first version',
            doneCount: 0,
            totalCount: 1,
        });
        expect(
            data.carryOver.map(group => [
                group.areaId,
                group.tasks.map(task => task.id),
            ]),
        ).toEqual([
            [work, [goal]],
            [study, [keep, drop]],
        ]);
    });

    it('recaps the work of each day and the time it was mostly done at, and shares the week', async () => {
        const { auth, work, study } = await planned();
        const none = await share(auth);
        expect(none.status).toBe(404);
        expect(none.body.module).toBe('closes');
        await post(auth, '/v1/sessions/create', {
            areaId: study,
            date: '2026-12-15',
            startMinute: 480,
            minutes: 120,
        });

        const data = (await recap(auth)).body.data;

        expect(data.areas).toMatchObject([
            { areaId: work, loggedMinutes: 0 },
            { areaId: study, loggedMinutes: 120 },
        ]);
        expect(data.days[1]).toEqual({
            date: '2026-12-15',
            note: null,
            areas: [{ areaId: study, minutes: 120 }],
        });
        expect(data.best).toEqual({ prayer: 'fajr', minutes: 120 });

        const shared = await share(auth);
        expect(shared.status).toBe(200);
        expect(shared.body.data.status).toBe('ready');
        const image = await request(server()).get(
            new URL(shared.body.data.url).pathname,
        );
        expect(image.status).toBe(200);
        expect(image.headers['content-type']).toBe('image/png');
    });

    it('answers 404 plans.notFound for the recap of a week without a plan', async () => {
        const auth = await signUp();

        const response = await recap(auth);

        expect(response.status).toBe(404);
        expect(response.body).toMatchObject({
            module: 'plans',
            statusCodeKey: 'notFound',
        });
    });

    it('completes the week: saves the verdict, wraps the plan, keeps carried tasks, drops the others from the week only, creates next week', async () => {
        const { auth, work, study, keep, drop, later, goal } = await planned();

        const response = await complete(auth, {
            verdict: 'achieved',
            carryTaskIds: [keep, goal],
            nextPlan: nextPlan(work, study),
        });

        expect(response.status).toBe(201);
        const data = ReviewsSchema.parse(response.body.data);
        expect(data).toMatchObject({
            weekStart: '2026-12-14',
            verdict: 'achieved',
            carriedTaskIds: [keep, goal],
            droppedTaskIds: [drop],
            // "achieved" with the goal task still open.
            mismatchHint: true,
            nextPlan: { weekStart: '2026-12-21', status: 'active' },
        });
        expect((await plan(auth)).status).toBe('wrapped');
        const after = await tasks(auth);
        const flags = (id: string) => after.find(task => task.id === id);
        expect(flags(keep)).toMatchObject({ thisWeek: true, areaId: study });
        expect(flags(goal)).toMatchObject({ thisWeek: true, areaId: work });
        // Unticked: leaves the week but stays in its area.
        expect(flags(drop)).toMatchObject({ thisWeek: false, areaId: study });
        // Carried but not a goal of next week: no longer a goal task.
        expect(flags(goal)).toMatchObject({ isGoal: false });
        expect(flags(later)).toMatchObject({ thisWeek: false });
    });

    it('drops an unticked goal task from the week and from the goals', async () => {
        const { auth, work, study, goal } = await planned();

        const response = await complete(auth, {
            verdict: 'not',
            carryTaskIds: [],
            nextPlan: nextPlan(work, study),
        });

        expect(response.status).toBe(201);
        // "not" with the goal task still open: no hint.
        expect(response.body.data.mismatchHint).toBe(false);
        expect(
            (await tasks(auth)).find(task => task.id === goal),
        ).toMatchObject({ thisWeek: false, isGoal: false, areaId: work });
    });

    it("keeps next week's plan when it was planned early, and its goal task in the week", async () => {
        const { auth, work, study, keep, drop } = await planned();
        await post(auth, '/v1/plans/create', {
            ...nextPlan(work, study),
            goalText: 'Planned early already',
            goalTaskIds: [drop],
        });

        const response = await complete(auth, {
            verdict: 'partly',
            carryTaskIds: [keep],
            nextPlan: nextPlan(work, study),
        });

        expect(response.status).toBe(201);
        expect(response.body.data.nextPlan).toMatchObject({
            weekStart: '2026-12-21',
            goalText: 'Planned early already',
        });
        expect(response.body.data.droppedTaskIds).not.toContain(drop);
        expect(
            (await tasks(auth)).find(task => task.id === drop),
        ).toMatchObject({ thisWeek: true, isGoal: true });
    });

    it('rolls everything back when the next plan has 8 points', async () => {
        const { auth, work, study, keep, drop } = await planned();

        const response = await complete(auth, {
            verdict: 'partly',
            carryTaskIds: [keep],
            nextPlan: nextPlan(work, study, 4),
        });

        expect(response.status).toBe(422);
        expect(response.body).toMatchObject({
            module: 'plans',
            statusCodeKey: 'pointsNotNine',
        });
        expect((await plan(auth)).status).toBe('active');
        expect(await plan(auth, '2026-12-21')).toBeNull();
        expect(
            (await tasks(auth)).find(task => task.id === drop),
        ).toMatchObject({ thisWeek: true });
        // Nothing was stored, so the wrap-up can still be completed.
        expect(
            (
                await complete(auth, {
                    verdict: 'partly',
                    carryTaskIds: [keep],
                    nextPlan: nextPlan(work, study),
                })
            ).status,
        ).toBe(201);
    });

    it('answers 409 reviews.alreadyCompleted the second time', async () => {
        const { auth, work, study } = await planned();
        const body = {
            verdict: 'not',
            carryTaskIds: [],
            nextPlan: nextPlan(work, study),
        };
        expect((await complete(auth, body)).status).toBe(201);

        const response = await complete(auth, body);

        expect(response.status).toBe(409);
        expect(response.body).toMatchObject({
            module: 'reviews',
            statusCodeKey: 'alreadyCompleted',
        });
    });

    it.each([
        [{ verdict: 'great' }, 'request', 'validation'],
        [{ carryTaskIds: ['not-a-uuid'] }, 'request', 'validation'],
        [{ extra: true }, 'request', 'validation'],
        [{ nextWeekStart: '2026-12-28' }, 'plans', 'weekInvalid'],
        [{ carryLater: true }, 'reviews', 'carryInvalid'],
    ])('refuses %j with 422 %s.%s', async (change, module, key) => {
        const { auth, work, study, later } = await planned();
        const { nextWeekStart, carryLater, ...rest } = change as {
            nextWeekStart?: string;
            carryLater?: boolean;
        };
        const body = {
            verdict: 'partly',
            carryTaskIds: carryLater ? [later] : [],
            nextPlan: {
                ...nextPlan(work, study),
                ...(nextWeekStart && { weekStart: nextWeekStart }),
            },
            ...rest,
        };

        const response = await complete(auth, body);

        expect(response.status).toBe(422);
        expect(response.body).toMatchObject({ module, statusCodeKey: key });
        expect((await plan(auth)).status).toBe('active');
    });

    it("never reads or changes another user's data", async () => {
        const owner = await planned();
        const other = await planned();

        const read = await recap(other.auth);
        const ids = read.body.data.carryOver.flatMap(
            (group: { tasks: { id: string }[] }) =>
                group.tasks.map(task => task.id),
        );
        expect(ids).not.toContain(owner.keep);

        // The owner's task is not one of the other user's open this-week tasks.
        const carry = await complete(other.auth, {
            verdict: 'partly',
            carryTaskIds: [owner.keep],
            nextPlan: nextPlan(other.work, other.study),
        });
        expect(carry.status).toBe(422);
        expect(carry.body).toMatchObject({ statusCodeKey: 'carryInvalid' });

        expect(
            (
                await complete(other.auth, {
                    verdict: 'partly',
                    carryTaskIds: [],
                    nextPlan: nextPlan(other.work, other.study),
                })
            ).status,
        ).toBe(201);
        expect((await plan(owner.auth)).status).toBe('active');
        expect(
            (await tasks(owner.auth)).find(task => task.id === owner.drop),
        ).toMatchObject({ thisWeek: true });

        // A user without a plan for the week cannot complete it.
        const stranger = await signUp();
        const none = await complete(stranger, {
            verdict: 'partly',
            carryTaskIds: [],
            nextPlan: nextPlan(owner.work, owner.study),
        });
        expect(none.status).toBe(404);
        expect(none.body).toMatchObject({
            module: 'plans',
            statusCodeKey: 'notFound',
        });
    });
});
