import { randomUUID } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

/** File name → text of every entry of a zip, read through its central directory. */
function unzip(zip: Buffer): Map<string, string> {
    const end = zip.length - 22;
    expect(zip.readUInt32LE(end)).toBe(0x06054b50);
    const files = new Map<string, string>();
    let at = zip.readUInt32LE(end + 16);
    for (let i = 0; i < zip.readUInt16LE(end + 10); i += 1) {
        const nameLength = zip.readUInt16LE(at + 28);
        const name = zip.toString('utf8', at + 46, at + 46 + nameLength);
        const local = zip.readUInt32LE(at + 42);
        const size = zip.readUInt32LE(local + 18);
        const start = local + 30 + zip.readUInt16LE(local + 26);
        files.set(
            name,
            inflateRawSync(zip.subarray(start, start + size)).toString('utf8'),
        );
        at += 46 + nameLength;
    }

    return files;
}

const ExportedTables = [
    'areas',
    'block_settings',
    'daily_closes',
    'dayparts',
    'habit_checks',
    'habits',
    'notes',
    'plan_goal_tasks',
    'plan_points',
    'plan_rebalances',
    'reminder_settings',
    'sessions',
    'sub_categories',
    'tasks',
    'user_avatars',
    'user_settings',
    'users',
    'weekly_plans',
    'weekly_reviews',
];

describe('Account: /v1/account (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    let pool: Pool;
    // Saturday 19 December 2026, 21:00 in Algiers: after Isha, so the day can be closed.
    const now = new Date('2026-12-19T20:00:00.000Z');
    const server = () => app.getHttpServer();
    const pushEndpoint = `https://fcm.googleapis.com/fcm/send/${randomUUID()}`;
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Account',
                client: 'mobile',
            });
        expect(response.status).toBe(201);

        return {
            id: response.body.data.user.id as string,
            auth: `Bearer ${response.body.data.tokens.accessToken as string}`,
            refreshToken: response.body.data.tokens.refreshToken as string,
        };
    };
    const send = async (
        method: 'post' | 'put',
        auth: string,
        path: string,
        body: object,
    ) => {
        const response = await request(server())
            [method](path)
            .set('Authorization', auth)
            .send(body);
        expect(response.status).toBeLessThan(300);

        return response.body.data;
    };
    /** A user with a row in every exported table that the API can fill on a Saturday evening, and a push subscription. */
    const seed = async (auth: string) => {
        await send('put', auth, '/v1/me/settings', {
            location: {
                lat: 36.7,
                lng: 3.0,
                timezone: 'Africa/Algiers',
                city: 'Algiers',
                countryCode: 'DZ',
            },
        });
        const area = (
            await send('post', auth, '/v1/areas/create', { name: 'Work' })
        ).id as string;
        const task = (
            await send('post', auth, '/v1/tasks/create', {
                title: '=HYPERLINK("x")',
                areaId: area,
                thisWeek: true,
            })
        ).id as string;
        await send('post', auth, '/v1/notes/create', { text: 'Call' });
        await send('post', auth, '/v1/plans/create', {
            weekStart: '2026-12-14',
            goalText: 'Ship the first version',
            goalTaskIds: [task],
            newGoalTasks: [],
            points: [{ areaId: area, points: 9 }],
            newAreas: [],
            scheduleMode: 'arrange',
        });
        await send('put', auth, '/v1/dayparts/update/after_isha', {
            parts: [{ areaId: area, minutes: 30 }],
        });
        await send('post', auth, '/v1/sessions/create', {
            areaId: area,
            taskId: task,
            date: '2026-12-19',
            startMinute: 600,
            minutes: 90,
        });
        const habit = (
            await send('post', auth, '/v1/habits/create', {
                name: 'Quran',
                block: 'after_isha',
                minutes: 30,
            })
        ).id as string;
        await send('post', auth, `/v1/habits/check/${habit}`, {});
        await send('post', auth, '/v1/closes/create', {
            date: '2026-12-19',
            mode: 'quiet',
        });
        await send('put', auth, '/v1/me/avatar', {
            image: Buffer.from([0xff, 0xd8, 0xff, 0xe0]).toString('base64'),
        });
        await send('post', auth, '/v1/reminders/subscriptions', {
            kind: 'webpush',
            endpoint: pushEndpoint,
            keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
        });
    };
    /** Rows that carry the user id, in every table of the schema that has a user column (and `users` itself). */
    const countRows = async (userId: string) => {
        const { rows: tables } = await pool.query<{ table_name: string }>(
            `select table_name from information_schema.columns
             where table_schema = 'public' and column_name = 'user_id'`,
        );
        const counts: Record<string, number> = {};
        for (const { table_name } of tables) {
            const { rows } = await pool.query<{ n: number }>(
                `select count(*)::int as n from "${table_name}" where user_id = $1`,
                [userId],
            );
            counts[table_name] = rows[0]?.n ?? 0;
        }
        const { rows } = await pool.query<{ n: number }>(
            'select count(*)::int as n from users where id = $1',
            [userId],
        );
        counts.users = rows[0]?.n ?? 0;

        return counts;
    };
    const exportOf = (auth: string, format: string) =>
        request(server())
            .get(`/v1/account/export?format=${format}`)
            .set('Authorization', auth)
            .buffer(true)
            .parse((response, done) => {
                const chunks: Buffer[] = [];
                response.on('data', (chunk: Buffer) => chunks.push(chunk));
                response.on('end', () => done(null, Buffer.concat(chunks)));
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
        pool = new Pool({ connectionString: readDatabaseUrl() });
    }, 60_000);

    afterAll(async () => {
        await pool?.end();
        await app?.close();
    });

    it('answers 401 to a deletion without a token', async () => {
        expect(
            (await request(server()).post('/v1/account/delete').send({}))
                .status,
        ).toBe(401);
    });

    it('exports JSON and a zip of CSVs with every table, only the owner rows, and no secret; then rate limits', async () => {
        const owner = await signUp();
        const other = await signUp();
        await seed(owner.auth);
        await seed(other.auth);

        const json = await exportOf(owner.auth, 'json');
        expect(json.status).toBe(200);
        expect(json.headers['content-type']).toContain('application/json');
        expect(json.headers['content-disposition']).toBe(
            'attachment; filename=tis3a-export-2026-12-19.json',
        );
        const text = (json.body as Buffer).toString('utf8');
        const tables = JSON.parse(text) as Record<
            string,
            Record<string, unknown>[]
        >;
        expect(Object.keys(tables).sort()).toEqual(ExportedTables);
        expect(tables.users).toEqual([
            expect.objectContaining({ id: owner.id }),
        ]);
        for (const name of ExportedTables) {
            for (const row of tables[name] ?? []) {
                expect(row.userId ?? row.id).toBe(owner.id);
            }
        }
        for (const filled of [
            'areas',
            'tasks',
            'notes',
            'weekly_plans',
            'dayparts',
            'plan_points',
            'sessions',
            'habits',
            'habit_checks',
            'daily_closes',
            'user_avatars',
        ]) {
            expect(tables[filled]?.length).toBeGreaterThan(0);
        }
        expect(text).not.toContain(other.id);
        expect(text).not.toMatch(/passwordHash|password_hash|tokenHash/);
        expect(text).not.toContain(owner.refreshToken);
        expect(text).not.toContain(pushEndpoint);

        const csv = await exportOf(owner.auth, 'csv');
        expect(csv.status).toBe(200);
        expect(csv.headers['content-type']).toBe('application/zip');
        expect(csv.headers['content-disposition']).toBe(
            'attachment; filename=tis3a-export-2026-12-19.zip',
        );
        const files = unzip(csv.body as Buffer);
        expect([...files.keys()].sort()).toEqual(
            ExportedTables.map(name => `${name}.csv`),
        );
        expect(files.get('tasks.csv')).toContain(`"'=HYPERLINK(""x"")"`);
        expect(files.get('users.csv')).not.toMatch(/password/i);
        expect([...files.values()].join('')).not.toContain(other.id);

        // Validation runs after the throttler: this third call counts toward the limit too.
        const invalid = await exportOf(owner.auth, 'xml');
        expect(invalid.status).toBe(422);
        expect(
            JSON.parse((invalid.body as Buffer).toString('utf8')),
        ).toMatchObject({ module: 'request', statusCodeKey: 'validation' });

        // The limit counts per user: the owner's fourth export within the hour is refused, with the retry time.
        const fourth = await exportOf(owner.auth, 'json');
        expect(fourth.status).toBe(429);
        expect(Number(fourth.headers['retry-after'])).toBeGreaterThan(0);
        expect(
            JSON.parse((fourth.body as Buffer).toString('utf8')),
        ).toMatchObject({
            module: 'app',
            statusCodeKey: 'tooManyRequests',
            metadata: { retryAfterSeconds: expect.any(Number) },
        });

        // Another user behind the same IP keeps the full budget.
        expect((await exportOf(other.auth, 'json')).status).toBe(200);
    });

    it('refuses a wrong or missing phrase and changes nothing', async () => {
        const owner = await signUp();
        await seed(owner.auth);
        const before = await countRows(owner.id);

        const wrong = await request(server())
            .post('/v1/account/delete')
            .set('Authorization', owner.auth)
            .send({ confirmation: 'delete' });
        expect(wrong.status).toBe(422);
        expect(wrong.body).toMatchObject({
            module: 'account',
            statusCodeKey: 'confirmationMismatch',
        });

        const missing = await request(server())
            .post('/v1/account/delete')
            .set('Authorization', owner.auth)
            .send({});
        expect(missing.status).toBe(422);
        expect(missing.body).toMatchObject({
            module: 'request',
            statusCodeKey: 'validation',
        });

        expect(await countRows(owner.id)).toEqual(before);
    });

    it('starts fresh: all the user made is gone, the account, its settings and the other user stay', async () => {
        const owner = await signUp();
        const other = await signUp();
        await seed(owner.auth);
        await seed(other.auth);
        await send('post', owner.auth, '/v1/me/onboarding/complete', {});
        const before = await countRows(owner.id);
        const otherBefore = await countRows(other.id);

        const wrong = await request(server())
            .post('/v1/account/start-fresh')
            .set('Authorization', owner.auth)
            .send({ confirmation: 'delete' });
        expect(wrong.status).toBe(422);
        expect(await countRows(owner.id)).toEqual(before);

        const fresh = await request(server())
            .post('/v1/account/start-fresh')
            .set('Authorization', owner.auth)
            .send({ confirmation: 'احذف' });
        expect(fresh.status).toBe(204);

        const kept = [
            'users',
            'user_settings',
            'user_avatars',
            'block_settings',
            'reminder_settings',
            'push_subscriptions',
            'reminder_deliveries',
            'refresh_tokens',
            'auth_tokens',
        ];
        expect(await countRows(owner.id)).toEqual(
            Object.fromEntries(
                Object.entries(before).map(([table, n]) => [
                    table,
                    kept.includes(table) ? n : 0,
                ]),
            ),
        );
        expect(await countRows(other.id)).toEqual(otherBefore);
        const me = await request(server())
            .get('/v1/me')
            .set('Authorization', owner.auth);
        expect(me.body.data).toMatchObject({ onboarded: false });
        expect(me.body.data.settings.city).toBe('Algiers');
    });

    it('deletes the user and every owned row, leaves the other user untouched, and clears cookies', async () => {
        const owner = await signUp();
        const other = await signUp();
        await seed(owner.auth);
        await seed(other.auth);
        const otherBefore = await countRows(other.id);
        expect(Object.values(await countRows(owner.id)).some(n => n > 0)).toBe(
            true,
        );

        const deleted = await request(server())
            .post('/v1/account/delete')
            .set('Authorization', owner.auth)
            .send({ confirmation: ' احذف ' });
        expect(deleted.status).toBe(204);
        const cleared = [deleted.headers['set-cookie'] ?? []].flat();
        for (const name of ['tis3a_at', 'tis3a_rt', 'tis3a_csrf']) {
            expect(cleared.some(cookie => cookie.startsWith(`${name}=;`))).toBe(
                true,
            );
        }

        const after = await countRows(owner.id);
        expect(Object.entries(after).filter(([, n]) => n > 0)).toEqual([]);
        expect(await countRows(other.id)).toEqual(otherBefore);

        const refresh = await request(server())
            .post('/v1/auth/refresh')
            .send({ client: 'mobile', refreshToken: owner.refreshToken });
        expect(refresh.status).toBe(401);
    });
});
