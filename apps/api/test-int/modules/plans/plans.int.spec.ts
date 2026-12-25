import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { localDate } from '@common/clock/utils/clock.util';
import { weekStartOf } from '@common/prayer/utils/prayer.week.util';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/plans (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const server = () => app.getHttpServer();
    const algiers = {
        lat: 36.7,
        lng: 3.0,
        timezone: 'Africa/Algiers',
        city: 'Algiers',
        countryCode: 'DZ',
    };
    const shift = (date: string, days: number) =>
        new Date(Date.parse(date) + days * 86_400_000)
            .toISOString()
            .slice(0, 10);
    // Users here keep the default Monday week start.
    const thisWeek = () =>
        weekStartOf(localDate(new Date(), algiers.timezone), 0) as string;
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Plans',
                client: 'mobile',
            });
        expect(response.status).toBe(201);
        const auth = `Bearer ${response.body.data.tokens.accessToken as string}`;
        const located = await request(server())
            .put('/v1/me/settings')
            .set('Authorization', auth)
            .send({ location: algiers });
        expect(located.status).toBe(200);

        return auth;
    };
    const makeArea = async (auth: string, name: string) =>
        (
            await request(server())
                .post('/v1/areas/create')
                .set('Authorization', auth)
                .send({ name })
        ).body.data.id as string;
    const makeTask = async (auth: string, title: string, areaId: string) =>
        (
            await request(server())
                .post('/v1/tasks/create')
                .set('Authorization', auth)
                .send({ title, areaId })
        ).body.data.id as string;
    const tasks = async (auth: string) =>
        (
            await request(server())
                .get('/v1/tasks/list')
                .set('Authorization', auth)
        ).body.data as {
            id: string;
            title: string;
            areaId: string;
            thisWeek: boolean;
            isGoal: boolean;
            state: string;
        }[];
    const areas = async (auth: string) =>
        (
            (
                await request(server())
                    .get('/v1/areas/list')
                    .set('Authorization', auth)
            ).body.data as { name: string }[]
        ).map(area => area.name);
    const get = (auth: string, weekStart: string) =>
        request(server())
            .get(`/v1/plans/get/${weekStart}`)
            .set('Authorization', auth);
    const create = (auth: string, body: object) =>
        request(server())
            .post('/v1/plans/create')
            .set('Authorization', auth)
            .send(body);
    const schedule = (auth: string, weekStart: string) =>
        request(server())
            .get(`/v1/plans/schedule/${weekStart}`)
            .set('Authorization', auth);
    const rebalance = (auth: string, weekStart: string, body: object) =>
        request(server())
            .post(`/v1/plans/rebalance/${weekStart}`)
            .set('Authorization', auth)
            .send(body);
    const plan = (points: { areaId: string; points: number }[]) => ({
        weekStart: thisWeek(),
        goalText: 'Finish the first draft',
        goalTaskIds: [],
        newGoalTasks: [],
        points,
        newAreas: [],
        scheduleMode: 'arrange',
    });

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
        for (const response of [
            await request(server()).get(`/v1/plans/get/${thisWeek()}`),
            await request(server()).post('/v1/plans/create').send({}),
            await request(server()).get(`/v1/plans/schedule/${thisWeek()}`),
            await request(server())
                .post(`/v1/plans/rebalance/${thisWeek()}`)
                .send({}),
        ]) {
            expect(response.status).toBe(401);
        }
    });

    it('creates the week with new areas and goal tasks, then reads it back', async () => {
        const auth = await signUp();
        const work = await makeArea(auth, 'Work');
        const draft = await makeTask(auth, 'Draft', work);

        const created = await create(auth, {
            ...plan([{ areaId: work, points: 4 }]),
            goalTaskIds: [draft],
            newGoalTasks: ['Outline'],
            newAreas: [{ name: 'Study', points: 5 }],
            scheduleMode: 'own',
        });

        expect(created.status).toBe(201);
        const study = created.body.data.points[1].areaId as string;
        expect(created.body.data).toMatchObject({
            weekStart: thisWeek(),
            goalText: 'Finish the first draft',
            scheduleMode: 'own',
            status: 'active',
            points: [
                { areaId: work, points: 4, plannedMinutes: 510 },
                { areaId: study, points: 5, plannedMinutes: 630 },
            ],
            goalTasks: [
                { id: draft, isGoal: true, thisWeek: true },
                {
                    title: 'Outline',
                    areaId: study,
                    isGoal: true,
                    thisWeek: true,
                },
            ],
            rebalances: [],
        });
        expect(await areas(auth)).toEqual(['Work', 'Study']);
        expect((await get(auth, thisWeek())).body.data).toEqual(
            created.body.data,
        );
    });

    it('reads null for a week without a plan and creates nothing by reading', async () => {
        const auth = await signUp();

        const next = shift(thisWeek(), 7);
        expect((await get(auth, next)).body).toEqual({ data: null });
        expect((await get(auth, next)).body).toEqual({ data: null });
        expect((await get(auth, thisWeek())).body).toEqual({ data: null });
    });

    it('answers 422 plans.pointsNotNine for 8 or 10 points', async () => {
        const auth = await signUp();
        const work = await makeArea(auth, 'Work');

        for (const body of [
            plan([{ areaId: work, points: 8 }]),
            {
                ...plan([{ areaId: work, points: 9 }]),
                newAreas: [{ name: 'Home', points: 1 }],
            },
        ]) {
            const response = await create(auth, body);
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'plans',
                statusCodeKey: 'pointsNotNine',
                statusCode: 51802,
            });
        }
    });

    it('refuses invalid inputs with their documented status codes and keys', async () => {
        const auth = await signUp();
        const work = await makeArea(auth, 'Work');
        const valid = plan([{ areaId: work, points: 9 }]);

        for (const [body, key] of [
            [{ ...valid, goalText: 'Too short' }, 'goalTooShort'],
            [{ ...valid, weekStart: shift(thisWeek(), -7) }, 'weekOver'],
            [{ ...valid, weekStart: shift(thisWeek(), 1) }, 'weekInvalid'],
            [{ ...valid, weekStart: shift(thisWeek(), 14) }, 'weekInvalid'],
        ] as const) {
            const response = await create(auth, body);
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'plans',
                statusCodeKey: key,
            });
        }
        for (const response of [
            await create(auth, { ...valid, weekStart: '2026-02-30' }),
            await create(auth, { ...valid, goalText: 'x'.repeat(201) }),
            await create(auth, {
                ...valid,
                points: [{ areaId: work, points: -1 }],
            }),
            await create(auth, {
                ...valid,
                points: [{ areaId: work, points: 4.5 }],
            }),
            await create(auth, {
                ...valid,
                points: [
                    { areaId: work, points: 4 },
                    { areaId: work, points: 5 },
                ],
            }),
            await create(auth, { ...valid, scheduleMode: 'later' }),
            await create(auth, { ...valid, extra: true }),
            await get(auth, 'not-a-date'),
            await schedule(auth, '2026-02-30'),
        ]) {
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
    });

    it('rolls back new areas, goal tasks and points when a part fails', async () => {
        const auth = await signUp();
        const work = await makeArea(auth, 'Work');
        const draft = await makeTask(auth, 'Draft', work);
        const before = await tasks(auth);

        const failed = await create(auth, {
            ...plan([{ areaId: work, points: 4 }]),
            goalTaskIds: [draft, randomUUID()],
            newGoalTasks: ['Outline'],
            newAreas: [{ name: 'Study', points: 5 }],
        });

        expect(failed.status).toBe(404);
        expect(failed.body).toMatchObject({
            module: 'tasks',
            statusCodeKey: 'notFound',
        });
        expect(await areas(auth)).toEqual(['Work']);
        expect(await tasks(auth)).toEqual(before);
        expect((await get(auth, thisWeek())).body.data).toBeNull();

        expect(
            (await create(auth, plan([{ areaId: work, points: 9 }]))).status,
        ).toBe(201);
        const again = await create(auth, {
            ...plan([{ areaId: work, points: 4 }]),
            newAreas: [{ name: 'Garden', points: 5 }],
        });
        expect(again.status).toBe(409);
        expect(again.body).toMatchObject({
            module: 'plans',
            statusCodeKey: 'alreadyExists',
        });
        expect(await areas(auth)).toEqual(['Work']);
    });

    it('lists tasks of a 0-point area as parked, unless done', async () => {
        const auth = await signUp();
        const work = await makeArea(auth, 'Work');
        const home = await makeArea(auth, 'Home');
        const garden = await makeArea(auth, 'Garden');
        const read = await makeTask(auth, 'Read', work);
        const cook = await makeTask(auth, 'Cook', home);
        const weed = await makeTask(auth, 'Weed', garden);
        const sweep = await makeTask(auth, 'Sweep', home);
        await request(server())
            .put(`/v1/tasks/update/${sweep}`)
            .set('Authorization', auth)
            .send({ done: true });
        const states = async () =>
            Object.fromEntries(
                (await tasks(auth)).map(task => [task.id, task.state]),
            );
        expect(await states()).toEqual({
            [read]: 'pending',
            [cook]: 'pending',
            [weed]: 'pending',
            [sweep]: 'done',
        });

        await create(auth, {
            ...plan([
                { areaId: work, points: 9 },
                { areaId: home, points: 0 },
            ]),
            weekStart: shift(thisWeek(), 7),
        });
        expect((await states())[cook]).toBe('pending');

        await create(
            auth,
            plan([
                { areaId: work, points: 9 },
                { areaId: home, points: 0 },
            ]),
        );
        expect(await states()).toEqual({
            [read]: 'pending',
            [cook]: 'parked',
            [weed]: 'parked',
            [sweep]: 'done',
        });
    });

    it('drops the goal link of a deleted goal task and still reads the plan', async () => {
        const auth = await signUp();
        const work = await makeArea(auth, 'Work');
        const draft = await makeTask(auth, 'Draft', work);
        const edit = await makeTask(auth, 'Edit', work);
        await create(auth, {
            ...plan([{ areaId: work, points: 9 }]),
            goalTaskIds: [draft, edit],
        });

        const removed = await request(server())
            .delete(`/v1/tasks/delete/${draft}`)
            .set('Authorization', auth);

        expect(removed.status).toBe(204);
        const read = await get(auth, thisWeek());
        expect(read.status).toBe(200);
        expect(
            read.body.data.goalTasks.map((task: { id: string }) => task.id),
        ).toEqual([edit]);
    });

    it("never reads, uses or changes another user's plans, areas and tasks", async () => {
        const owner = await signUp();
        const other = await signUp();
        const work = await makeArea(owner, 'Work');
        const draft = await makeTask(owner, 'Draft', work);
        const created = await create(owner, {
            ...plan([{ areaId: work, points: 9 }]),
            goalTaskIds: [draft],
        });
        const home = await makeArea(other, 'Home');

        expect((await get(other, thisWeek())).body.data).toBeNull();
        const usesArea = await create(
            other,
            plan([{ areaId: work, points: 9 }]),
        );
        expect(usesArea.status).toBe(404);
        expect(usesArea.body).toMatchObject({
            module: 'plans',
            statusCodeKey: 'notFound',
        });
        const usesTask = await create(other, {
            ...plan([{ areaId: home, points: 9 }]),
            goalTaskIds: [draft],
        });
        expect(usesTask.status).toBe(404);
        expect(usesTask.body).toMatchObject({
            module: 'tasks',
            statusCodeKey: 'notFound',
        });
        expect((await get(other, thisWeek())).body.data).toBeNull();
        expect((await get(owner, thisWeek())).body.data).toEqual(
            created.body.data,
        );
        const othersSchedule = await schedule(other, thisWeek());
        expect(othersSchedule.status).toBe(404);
        expect(othersSchedule.body).toMatchObject({
            module: 'plans',
            statusCodeKey: 'notFound',
        });
    });

    describe('GET /v1/plans/schedule/:weekStart', () => {
        type Day = {
            date: string;
            blocks: {
                name: string;
                areaId: string | null;
                plannedMinutes: number | null;
            }[];
        };
        const rest = [
            'before_fajr',
            'before_asr',
            'before_maghrib',
            'after_isha',
        ];

        it('answers 404 plans.notFound for a week without a plan', async () => {
            const auth = await signUp();

            const response = await schedule(auth, thisWeek());

            expect(response.status).toBe(404);
            expect(response.body).toMatchObject({
                module: 'plans',
                statusCodeKey: 'notFound',
                statusCode: 51800,
            });
        });

        it('places sessions that add up to the hours of each area, none in rest blocks', async () => {
            const auth = await signUp();
            const work = await makeArea(auth, 'Work');
            const study = await makeArea(auth, 'Study');
            const home = await makeArea(auth, 'Home');
            const idle = await makeArea(auth, 'Idle');
            // Next week: all of it is ahead, whatever the day the test runs.
            const weekStart = shift(thisWeek(), 7);
            expect(
                (
                    await create(auth, {
                        ...plan([
                            { areaId: work, points: 4 },
                            { areaId: study, points: 3 },
                            { areaId: home, points: 2 },
                            { areaId: idle, points: 0 },
                        ]),
                        weekStart,
                    })
                ).status,
            ).toBe(201);

            const response = await schedule(auth, weekStart);

            expect(response.status).toBe(200);
            const { days, minutesLeft, scheduleMode } = response.body.data as {
                days: Day[];
                minutesLeft: unknown;
                scheduleMode: string;
            };
            expect(scheduleMode).toBe('arrange');
            expect(minutesLeft).toBeNull();
            expect(days.map(day => day.date)).toEqual(
                Array.from({ length: 7 }, (_, i) => shift(weekStart, i)),
            );
            const blocks = days.flatMap(day => day.blocks);
            expect(
                [work, study, home, idle].map(areaId =>
                    blocks
                        .filter(block => block.areaId === areaId)
                        .reduce(
                            (sum, block) => sum + (block.plannedMinutes ?? 0),
                            0,
                        ),
                ),
            ).toEqual([510, 390, 240, 0]);
            expect(
                blocks.some(
                    ({ name, areaId }) => areaId && rest.includes(name),
                ),
            ).toBe(false);
        });

        it('leaves every block unassigned in own mode and lists the minutes left per area', async () => {
            const auth = await signUp();
            const work = await makeArea(auth, 'Work');
            const study = await makeArea(auth, 'Study');
            await create(auth, {
                ...plan([
                    { areaId: work, points: 4 },
                    { areaId: study, points: 5 },
                ]),
                scheduleMode: 'own',
            });

            const { data } = (await schedule(auth, thisWeek())).body as {
                data: { days: Day[]; minutesLeft: unknown };
            };

            expect(
                data.days.flatMap(day => day.blocks.map(b => b.areaId)),
            ).toEqual(expect.not.arrayContaining([expect.any(String)]));
            expect(data.minutesLeft).toEqual([
                { areaId: work, minutes: 510 },
                { areaId: study, minutes: 630 },
            ]);
        });
    });

    describe('POST /v1/plans/rebalance/:weekStart', () => {
        type Point = { areaId: string; points: number };
        const today = () => localDate(new Date(), algiers.timezone);
        const planned = async () => {
            const auth = await signUp();
            const work = await makeArea(auth, 'Work');
            const study = await makeArea(auth, 'Study');
            expect(
                (
                    await create(
                        auth,
                        plan([
                            { areaId: work, points: 6 },
                            { areaId: study, points: 3 },
                        ]),
                    )
                ).status,
            ).toBe(201);

            return { auth, work, study };
        };

        it('applies from today, keeps the earlier days and the history, the later of two the same day winning', async () => {
            const { auth, work, study } = await planned();

            const first = await rebalance(auth, thisWeek(), {
                points: [{ areaId: study, points: 9 }],
            });
            expect(first.status).toBe(200);
            const second = await rebalance(auth, thisWeek(), {
                points: [
                    { areaId: work, points: 1 },
                    { areaId: study, points: 8 },
                ],
            });
            expect(second.status).toBe(200);

            const { data } = (await get(auth, thisWeek())).body as {
                data: {
                    points: Point[];
                    rebalances: {
                        effectiveDate: string;
                        before: object;
                        after: object;
                    }[];
                };
            };
            expect(data).toEqual(second.body.data);
            expect(
                data.points.map(({ areaId, points }) => ({ areaId, points })),
            ).toEqual(
                expect.arrayContaining([
                    { areaId: work, points: 1 },
                    { areaId: study, points: 8 },
                ]),
            );
            expect(data.rebalances).toEqual([
                {
                    effectiveDate: today(),
                    appliedAt: expect.any(String),
                    before: { [work]: 6, [study]: 3 },
                    after: { [work]: 0, [study]: 9 },
                },
                {
                    effectiveDate: today(),
                    appliedAt: expect.any(String),
                    before: { [work]: 0, [study]: 9 },
                    after: { [work]: 1, [study]: 8 },
                },
            ]);

            // Made and changed today: nothing is placed on the days before.
            const { days } = (await schedule(auth, thisWeek())).body.data as {
                days: {
                    date: string;
                    blocks: { name: string; areaId: string | null }[];
                }[];
            };
            expect(
                days
                    .filter(day => day.date < today())
                    .flatMap(day => day.blocks)
                    .every(block => block.areaId === null),
            ).toBe(true);
        });

        it('runs overlapping rebalances one after the other, each from the points the other left', async () => {
            const { auth, work, study } = await planned();

            const responses = await Promise.all([
                rebalance(auth, thisWeek(), {
                    points: [{ areaId: study, points: 9 }],
                }),
                rebalance(auth, thisWeek(), {
                    points: [{ areaId: work, points: 9 }],
                }),
            ]);

            expect(responses.map(response => response.status)).toEqual([
                200, 200,
            ]);
            const { rebalances } = (await get(auth, thisWeek())).body.data as {
                rebalances: { before: object; after: object }[];
            };
            expect(rebalances).toHaveLength(2);
            expect(rebalances[1]?.before).toEqual(rebalances[0]?.after);
        });

        it('answers 422 plans.rebalanceUnchanged for the current points and stores nothing', async () => {
            const { auth, work, study } = await planned();

            const response = await rebalance(auth, thisWeek(), {
                points: [
                    { areaId: study, points: 3 },
                    { areaId: work, points: 6 },
                ],
            });

            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'plans',
                statusCodeKey: 'rebalanceUnchanged',
            });
            expect((await get(auth, thisWeek())).body.data.rebalances).toEqual(
                [],
            );
        });

        it('refuses invalid inputs with their documented status codes and keys', async () => {
            const { auth, work } = await planned();
            const nine = { points: [{ areaId: work, points: 9 }] };

            for (const [response, status, key] of [
                [
                    await rebalance(auth, thisWeek(), {
                        points: [{ areaId: work, points: 8 }],
                    }),
                    422,
                    'pointsNotNine',
                ],
                [
                    await rebalance(auth, shift(thisWeek(), -7), nine),
                    422,
                    'weekOver',
                ],
                [
                    await rebalance(auth, shift(thisWeek(), 7), nine),
                    422,
                    'weekInvalid',
                ],
                [
                    await rebalance(auth, thisWeek(), {
                        points: [{ areaId: randomUUID(), points: 9 }],
                    }),
                    404,
                    'notFound',
                ],
                [
                    await rebalance(await signUp(), thisWeek(), nine),
                    404,
                    'notFound',
                ],
            ] as const) {
                expect(response.status).toBe(status);
                expect(response.body).toMatchObject({
                    module: 'plans',
                    statusCodeKey: key,
                });
            }
            for (const response of [
                await rebalance(auth, '2026-02-30', nine),
                await rebalance(auth, thisWeek(), {}),
                await rebalance(auth, thisWeek(), { ...nine, extra: true }),
                await rebalance(auth, thisWeek(), {
                    points: [{ areaId: work, points: -1 }],
                }),
                await rebalance(auth, thisWeek(), {
                    points: [{ areaId: work, points: 4.5 }],
                }),
                await rebalance(auth, thisWeek(), {
                    points: [
                        { areaId: work, points: 4 },
                        { areaId: work, points: 5 },
                    ],
                }),
            ]) {
                expect(response.status).toBe(422);
                expect(response.body).toMatchObject({
                    module: 'request',
                    statusCodeKey: 'validation',
                });
            }
        });

        it("never reads or changes another user's plan or areas", async () => {
            const owner = await planned();
            const other = await signUp();
            const mine = await makeArea(other, 'Mine');
            await create(other, plan([{ areaId: mine, points: 9 }]));

            const response = await rebalance(other, thisWeek(), {
                points: [{ areaId: owner.study, points: 9 }],
            });

            expect(response.status).toBe(404);
            const ownerPlan = (await get(owner.auth, thisWeek())).body.data as {
                points: Point[];
                rebalances: unknown[];
            };
            expect(ownerPlan.rebalances).toEqual([]);
            expect(
                ownerPlan.points.find(p => p.areaId === owner.work)?.points,
            ).toBe(6);
        });
    });
});
