import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { and, eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import type { DatabaseService } from '@common/database/services/database.service';
import type {
    IPushPayload,
    IPushTarget,
} from '@common/push/interfaces/push.interface';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import type { RemindersDeliveryDomain } from '@modules/reminders/domains/reminders.delivery.domain';
import type { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import { pushSubscriptionsTable } from '@modules/reminders/tables/reminders.push-subscriptions.table';
import { reminderDeliveriesTable } from '@modules/reminders/tables/reminders.reminder-deliveries.table';
import { reminderSettingsTable } from '@modules/reminders/tables/reminders.reminder-settings.table';
import type { UsersDomain } from '@modules/users/domains/users.domain';
import { usersTable } from '@modules/users/tables/users.table';
import { userSettingsTable } from '@modules/users/tables/users.user-settings.table';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('reminders.plan and reminders.send (PostgreSQL)', () => {
    let app: INestApplication;
    let database: DatabaseService;
    let delivery: RemindersDeliveryDomain;
    let reminders: RemindersDomain;
    let days: DaysDomain;
    let users: UsersDomain;
    /** `null`: the real time (tokens are checked against the clock). */
    let fixedNow: Date | null = null;
    /** When set (a `performance.now()` reading), the fixed clock moves on with real time from that moment. */
    let fixedSince: number | null = null;
    const sent: string[] = [];
    const send = vi.fn(async (target: IPushTarget, payload: IPushPayload) => {
        expect(payload.title).toBeTruthy();
        // a slow push service, so two concurrent runs overlap
        await new Promise(resolve => setTimeout(resolve, 20));
        sent.push(target.kind === 'expo' ? target.token : target.endpoint);

        return 'ok' as const;
    });
    const mecca = { lat: 21.4225, lng: 39.8262, timezone: 'Asia/Riyadh' };
    const date = '2026-03-10';

    /** Users with a location, reminders on and one Expo device; returns their ids and tokens. */
    const seedUsers = async (count: number, leadMinutes = 15) => {
        const users = await database.client
            .insert(usersTable)
            .values(
                Array.from({ length: count }, () => ({
                    email: `${randomUUID()}@example.com`,
                    displayName: 'Reminders',
                })),
            )
            .returning({ id: usersTable.id });
        const ids = users.map(({ id }) => id);
        await database.client
            .insert(userSettingsTable)
            .values(ids.map(userId => ({ userId, city: 'Makkah', ...mecca })));
        await database.client
            .insert(reminderSettingsTable)
            .values(
                ids.map(userId => ({ userId, enabled: true, leadMinutes })),
            );
        const tokens = ids.map(() => `ExponentPushToken[${randomUUID()}]`);
        await database.client.insert(pushSubscriptionsTable).values(
            ids.map((userId, i) => ({
                userId,
                kind: 'expo' as const,
                endpoint: tokens[i] ?? '',
            })),
        );

        return { ids, tokens };
    };
    const dhuhrOf = async (userId: string) =>
        (await days.dayFor(userId, date)).times.instants.dhuhr;
    const insertDue = async (userIds: string[], dueAt: Date) => {
        await database.client.insert(reminderDeliveriesTable).values(
            userIds.map(userId => ({
                userId,
                localDate: date,
                prayer: 'dhuhr' as const,
                dueAt,
            })),
        );
    };
    const rowsOf = (userIds: string[]) =>
        database.client
            .select()
            .from(reminderDeliveriesTable)
            .where(inArray(reminderDeliveriesTable.userId, userIds));

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = readDatabaseUrl();
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';
        const { AppModule } = await import('@app/app.module');
        const { PushService } =
            await import('@common/push/services/push.service');
        const { ClockService } =
            await import('@common/clock/services/clock.service');
        const { DatabaseService: Database } =
            await import('@common/database/services/database.service');
        const { RemindersDeliveryDomain: Delivery } =
            await import('@modules/reminders/domains/reminders.delivery.domain');
        const { RemindersDomain: Reminders } =
            await import('@modules/reminders/domains/reminders.domain');
        const { DaysDomain: Days } =
            await import('@modules/days/domains/days.domain');
        const { UsersDomain: Users } =
            await import('@modules/users/domains/users.domain');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(PushService)
            .useValue({ send, getPublicKey: () => 'test-public-key' })
            .overrideProvider(ClockService)
            .useValue({
                now: () =>
                    fixedNow
                        ? new Date(
                              fixedNow.getTime() +
                                  (fixedSince === null
                                      ? 0
                                      : performance.now() - fixedSince),
                          )
                        : new Date(),
            })
            .compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();
        database = app.get(Database, { strict: false });
        delivery = app.get(Delivery, { strict: false });
        reminders = app.get(Reminders, { strict: false });
        days = app.get(Days, { strict: false });
        users = app.get(Users, { strict: false });
    }, 60_000);

    afterAll(async () => {
        await app?.close();
    });

    beforeEach(() => {
        fixedNow = null;
        fixedSince = null;
        sent.length = 0;
        send.mockClear();
    });

    describe('reminders.plan', () => {
        it('writes one row per enabled prayer for today and tomorrow, once, due lead minutes early', async () => {
            const { ids } = await seedUsers(1);
            const [userId = ''] = ids;
            // midnight in Makkah on the 10th
            fixedNow = new Date(`${date}T00:00:00+03:00`);

            await delivery.plan();
            await delivery.plan();

            const rows = await rowsOf(ids);
            expect(rows).toHaveLength(10);
            expect(rows.every(row => row.status === 'scheduled')).toBe(true);
            const dhuhr = rows.find(
                row => row.localDate === date && row.prayer === 'dhuhr',
            );
            expect(dhuhr?.dueAt.getTime()).toBe(
                (await dhuhrOf(userId)).getTime() - 15 * 60_000,
            );
        });

        it('refreshes the due time of a scheduled row, never of a final one, and drops rows outside today and tomorrow', async () => {
            const { ids } = await seedUsers(1);
            const [userId = ''] = ids;
            const wrong = new Date('2026-03-10T00:00:00Z');
            await database.client.insert(reminderDeliveriesTable).values([
                { userId, localDate: date, prayer: 'dhuhr', dueAt: wrong },
                {
                    userId,
                    localDate: date,
                    prayer: 'asr',
                    dueAt: wrong,
                    status: 'sent',
                },
                {
                    userId,
                    localDate: '2026-03-20',
                    prayer: 'isha',
                    dueAt: wrong,
                },
            ]);
            fixedNow = new Date(`${date}T00:00:00+03:00`);

            await delivery.plan();

            const rows = await rowsOf(ids);
            const find = (prayer: string, day = date) =>
                rows.find(
                    row => row.prayer === prayer && row.localDate === day,
                );
            expect(find('dhuhr')?.dueAt.getTime()).toBe(
                (await dhuhrOf(userId)).getTime() - 15 * 60_000,
            );
            expect(find('asr')).toMatchObject({ status: 'sent', dueAt: wrong });
            expect(find('isha', '2026-03-20')).toBeUndefined();
        });

        it('replans at once when the location changes, keeping a sent reminder (FR-04)', async () => {
            const { ids } = await seedUsers(1);
            const [userId = ''] = ids;
            fixedNow = new Date(`${date}T00:00:00+03:00`);
            await delivery.plan();
            await database.client
                .update(reminderDeliveriesTable)
                .set({ status: 'sent' })
                .where(
                    and(
                        eq(reminderDeliveriesTable.userId, userId),
                        eq(reminderDeliveriesTable.prayer, 'fajr'),
                        eq(reminderDeliveriesTable.localDate, date),
                    ),
                );
            const before = await dhuhrOf(userId);

            await users.updateSettings(userId, {
                location: {
                    lat: 24.4672,
                    lng: 39.6024,
                    city: 'Madinah',
                    countryCode: 'SA',
                    timezone: 'Asia/Riyadh',
                },
            });

            const after = await dhuhrOf(userId);
            expect(after.getTime()).not.toBe(before.getTime());
            const rows = await rowsOf(ids);
            expect(rows).toHaveLength(10);
            const dhuhr = rows.find(
                row => row.localDate === date && row.prayer === 'dhuhr',
            );
            expect(dhuhr?.dueAt.getTime()).toBe(after.getTime() - 15 * 60_000);
            expect(
                rows.find(
                    row => row.localDate === date && row.prayer === 'fajr',
                )?.status,
            ).toBe('sent');
        });

        it('plans nothing for a user without a location', async () => {
            const { ids } = await seedUsers(1);
            await database.client
                .update(userSettingsTable)
                .set({ lat: null, lng: null, timezone: null })
                .where(eq(userSettingsTable.userId, ids[0] ?? ''));
            fixedNow = new Date(`${date}T00:00:00+03:00`);

            await delivery.plan();

            expect(await rowsOf(ids)).toHaveLength(0);
        });

        it('a settings change deletes the future scheduled rows and the next run recreates them (FR-04)', async () => {
            const { ids } = await seedUsers(1);
            const [userId = ''] = ids;
            fixedNow = new Date(`${date}T00:00:00+03:00`);
            await delivery.plan();

            await reminders.updateSettings(userId, { fajr: false });
            expect(await rowsOf(ids)).toHaveLength(0);

            await delivery.plan();
            const rows = await rowsOf(ids);
            expect(rows).toHaveLength(8);
            expect(rows.some(row => row.prayer === 'fajr')).toBe(false);
        });
    });

    describe('reminders.send', () => {
        it('sends exactly one push when two runs process the same due row', async () => {
            const { ids, tokens } = await seedUsers(1);
            const dhuhr = await dhuhrOf(ids[0] ?? '');
            await insertDue(ids, new Date(dhuhr.getTime() - 15 * 60_000));
            fixedNow = new Date(dhuhr.getTime() - 10 * 60_000);

            await Promise.all([delivery.send(), delivery.send()]);

            expect(sent.filter(token => token === tokens[0])).toHaveLength(1);
            const [row] = await rowsOf(ids);
            expect(row).toMatchObject({ status: 'sent', channel: 'expo' });
            expect(row?.sentAt).toEqual(fixedNow);

            await delivery.send();
            expect(sent.filter(token => token === tokens[0])).toHaveLength(1);
        });

        it('marks a reminder whose prayer has passed skipped and sends nothing', async () => {
            const { ids, tokens } = await seedUsers(1);
            const dhuhr = await dhuhrOf(ids[0] ?? '');
            await insertDue(ids, new Date(dhuhr.getTime() - 15 * 60_000));
            fixedNow = new Date(dhuhr.getTime() + 2 * 60_000);

            await delivery.send();

            expect(sent).not.toContain(tokens[0]);
            expect((await rowsOf(ids))[0]).toMatchObject({
                status: 'skipped',
                error: 'passed',
                sentAt: null,
            });
        });

        it('sends at least 99 % of 1,000 due rows within 60 s of their due time with a stubbed sender', async () => {
            const { ids } = await seedUsers(1000);
            const dhuhr = await dhuhrOf(ids[0] ?? '');
            const dueAt = new Date(dhuhr.getTime() - 15 * 60_000);
            await insertDue(ids, dueAt);
            // the run starts the moment the rows fall due, and the clock moves with real time
            fixedNow = dueAt;
            fixedSince = performance.now();

            await delivery.send();

            const onTime = (await rowsOf(ids)).filter(
                row =>
                    row.status === 'sent' &&
                    row.sentAt !== null &&
                    row.sentAt.getTime() - row.dueAt.getTime() <= 60_000,
            );
            expect(onTime.length).toBeGreaterThanOrEqual(990);
        }, 120_000);
    });

    describe('GET /v1/reminders/due', () => {
        const server = () => app.getHttpServer();
        const signUp = async () => {
            const response = await request(server())
                .post('/v1/auth/register')
                .send({
                    email: `${randomUUID()}@example.com`,
                    password: 'correct-horse-battery',
                    displayName: 'Due',
                    client: 'mobile',
                });
            const auth = `Bearer ${response.body.data.tokens.accessToken as string}`;
            const me = await request(server())
                .get('/v1/me')
                .set('Authorization', auth);

            return { auth, userId: me.body.data.id as string };
        };
        const due = (auth: string) =>
            request(server())
                .get('/v1/reminders/due')
                .set('Authorization', auth);

        it('answers 401 without a token', async () => {
            expect(
                (await request(server()).get('/v1/reminders/due')).status,
            ).toBe(401);
        });

        /** A signed-up user in Makkah with reminders on, and the clock 10 minutes before Dhuhr on `date`. */
        const dueUser = async () => {
            const user = await signUp();
            await database.client
                .update(userSettingsTable)
                .set(mecca)
                .where(eq(userSettingsTable.userId, user.userId));
            await reminders.updateSettings(user.userId, { enabled: true });
            const dhuhr = await dhuhrOf(user.userId);

            return { ...user, dhuhr };
        };

        it('returns the due prayer from its reminder time until the prayer, and null otherwise', async () => {
            const { auth, userId, dhuhr } = await dueUser();
            fixedNow = new Date(dhuhr.getTime() - 10 * 60_000);
            expect((await due(auth)).body).toEqual({ data: null });

            await insertDue([userId], new Date(dhuhr.getTime() - 15 * 60_000));
            await database.client
                .update(reminderDeliveriesTable)
                .set({ status: 'sent' })
                .where(eq(reminderDeliveriesTable.userId, userId));

            const response = await due(auth);
            expect(response.status).toBe(200);
            expect(response.body.data).toEqual({
                prayer: 'dhuhr',
                at: dhuhr.toISOString(),
                minutesTo: 10,
            });

            fixedNow = new Date(dhuhr.getTime() + 60_000);
            expect((await due(auth)).body).toEqual({ data: null });

            fixedNow = new Date(dhuhr.getTime() - 10 * 60_000);
            await database.client
                .update(reminderDeliveriesTable)
                .set({ status: 'skipped' })
                .where(
                    and(
                        eq(reminderDeliveriesTable.userId, userId),
                        eq(reminderDeliveriesTable.prayer, 'dhuhr'),
                    ),
                );
            expect((await due(auth)).body).toEqual({ data: null });
        });

        it("never returns another user's due reminder", async () => {
            const a = await dueUser();
            const b = await dueUser();
            await insertDue(
                [a.userId],
                new Date(a.dhuhr.getTime() - 15 * 60_000),
            );
            fixedNow = new Date(a.dhuhr.getTime() - 10 * 60_000);

            expect((await due(a.auth)).body.data).toMatchObject({
                prayer: 'dhuhr',
            });
            expect((await due(b.auth)).body).toEqual({ data: null });
        });
    });

    describe('mute-today and timer actions (A2.9)', () => {
        const server = () => app.getHttpServer();
        const signUp = async () => {
            const response = await request(server())
                .post('/v1/auth/register')
                .send({
                    email: `${randomUUID()}@example.com`,
                    password: 'correct-horse-battery',
                    displayName: 'Mute',
                    client: 'mobile',
                });
            const auth = `Bearer ${response.body.data.tokens.accessToken as string}`;
            const me = await request(server())
                .get('/v1/me')
                .set('Authorization', auth);

            return { auth, userId: me.body.data.id as string };
        };
        /** Signed up in Makkah with reminders on and one Expo device. */
        const remindedUser = async () => {
            const user = await signUp();
            await database.client
                .update(userSettingsTable)
                .set(mecca)
                .where(eq(userSettingsTable.userId, user.userId));
            await reminders.updateSettings(user.userId, { enabled: true });
            const token = `ExponentPushToken[${randomUUID()}]`;
            await reminders.subscribe(user.userId, {
                kind: 'expo',
                endpoint: token,
                p256dh: null,
                auth: null,
                userAgent: null,
            });

            return { ...user, token };
        };
        const mute = (auth: string, method: 'post' | 'delete' = 'post') =>
            request(server())
                [method]('/v1/reminders/mute-today')
                .set('Authorization', auth);
        const payloadsTo = (token: string) =>
            send.mock.calls
                .filter(
                    ([target]) =>
                        target.kind === 'expo' && target.token === token,
                )
                .map(([, payload]) => payload);
        // 13:00 in Makkah (UTC+3)
        const oneOClock = new Date(`${date}T10:00:00Z`);

        it('mutes Asr, Maghrib and Isha after a mute at 13:00, and still sends the next Fajr', async () => {
            const { auth, userId, token } = await remindedUser();
            fixedNow = oneOClock;
            const tomorrowFajr = (await days.dayFor(userId, '2026-03-11')).times
                .instants.fajr;

            const muted = await mute(auth);
            expect(muted.status).toBe(200);
            expect(muted.body.data.mutedUntil).toBe(tomorrowFajr.toISOString());
            await delivery.replan(userId);
            const planned = (await rowsOf([userId])).sort(
                (a, b) => a.dueAt.getTime() - b.dueAt.getTime(),
            );
            for (const row of planned) {
                fixedNow = row.dueAt;
                await delivery.send();
            }

            const status = async (localDate: string, prayer: string) =>
                (await rowsOf([userId])).find(
                    row => row.localDate === localDate && row.prayer === prayer,
                );
            for (const prayer of ['asr', 'maghrib', 'isha']) {
                expect(await status(date, prayer)).toMatchObject({
                    status: 'skipped',
                    error: 'muted',
                });
            }
            expect(await status('2026-03-11', 'fajr')).toMatchObject({
                status: 'sent',
            });
            expect(payloadsTo(token)[0]).toMatchObject({ title: 'الفجر' });
        });

        it('unmutes with DELETE, and never mutes or unmutes another user', async () => {
            const a = await remindedUser();
            const b = await remindedUser();
            fixedNow = oneOClock;
            await mute(b.auth);

            expect((await mute(a.auth)).body.data.mutedUntil).not.toBeNull();
            const read = async (auth: string) =>
                (
                    await request(server())
                        .get('/v1/reminders/settings')
                        .set('Authorization', auth)
                ).body.data.mutedUntil;
            const unmuted = await mute(a.auth, 'delete');
            expect(unmuted.status).toBe(200);
            expect(unmuted.body.data.mutedUntil).toBeNull();
            expect(await read(a.auth)).toBeNull();
            expect(await read(b.auth)).not.toBeNull();
        });

        it('refuses a mute without a location and without a token', async () => {
            const { auth } = await signUp();
            const response = await mute(auth);
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'users',
                statusCodeKey: 'settingsIncomplete',
            });
            for (const method of ['post', 'delete'] as const) {
                expect(
                    (
                        await request(server())[method](
                            '/v1/reminders/mute-today',
                        )
                    ).status,
                ).toBe(401);
            }
        });

        it('offers pause and stop with working tokens only while a timer runs', async () => {
            const { auth, userId, token } = await remindedUser();
            const dhuhr = await dhuhrOf(userId);
            fixedNow = new Date(dhuhr.getTime() - 20 * 60_000);
            await insertDue([userId], new Date(dhuhr.getTime() - 15 * 60_000));
            const area = await request(server())
                .post('/v1/areas/create')
                .set('Authorization', auth)
                .send({ name: 'Work' });
            await request(server())
                .post('/v1/sessions/timer/start')
                .set('Authorization', auth)
                .send({ areaId: area.body.data.id });

            fixedNow = new Date(dhuhr.getTime() - 10 * 60_000);
            await delivery.send();
            const [withTimer] = payloadsTo(token);
            expect(withTimer).toMatchObject({
                actions: ['pause', 'stop'],
                actionTokens: {
                    pause: expect.stringMatching(/^pause\./),
                    stop: expect.stringMatching(/^stop\./),
                },
            });
            const action = await request(server())
                .post('/v1/sessions/timer/action')
                .send({ token: withTimer?.actionTokens?.stop });
            expect(action.status).toBe(204);

            // the stop ended the timer: the next reminder has no actions
            await database.client
                .delete(reminderDeliveriesTable)
                .where(eq(reminderDeliveriesTable.userId, userId));
            await insertDue([userId], new Date(dhuhr.getTime() - 15 * 60_000));
            await delivery.send();
            const [, withoutTimer] = payloadsTo(token);
            expect(withoutTimer).toBeDefined();
            expect(withoutTimer).not.toHaveProperty('actions');
            expect(withoutTimer).not.toHaveProperty('actionTokens');
        });
    });
});
