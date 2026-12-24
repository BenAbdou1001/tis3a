import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { TodaySchema } from '@modules/today/dtos/today.dto';
import type { TodayDto } from '@modules/today/dtos/today.dto';
import { WeeksSchema } from '@modules/weeks/dtos/weeks.dto';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/dayparts (HTTP + PostgreSQL)', () => {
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
                displayName: 'Dayparts',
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
    const today = async (auth: string) => {
        const response = await request(server())
            .get('/v1/today')
            .set('Authorization', auth);
        expect(response.status).toBe(200);

        return TodaySchema.parse(response.body.data);
    };
    const blockOf = ({ blocks }: TodayDto, name: string) =>
        blocks.find(block => block.name === name);
    const divide = (auth: string, block: string, parts: object[]) =>
        request(server())
            .put(`/v1/dayparts/update/${block}`)
            .set('Authorization', auth)
            .send({ parts });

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

    it('answers 401 without a token on every endpoint', async () => {
        for (const response of [
            await request(server())
                .put('/v1/dayparts/update/after_fajr')
                .send({ parts: [] }),
            await request(server()).delete('/v1/dayparts/delete/after_fajr'),
        ]) {
            expect(response.status).toBe(401);
        }
    });

    it('divides the running block from now: Today shows it and recommends the area of the part holding now', async () => {
        const auth = await signUp();
        const work = await area(auth, 'Work');
        const study = await area(auth, 'Study');
        await plan(auth, [{ areaId: work, points: 9 }], 'arrange');
        const before = await today(auth);
        expect(before.recommendation).toMatchObject({ areaId: work });
        expect(blockOf(before, 'after_fajr')).toMatchObject({
            areaId: work,
            division: null,
        });

        const parts = [
            { areaId: study, minutes: 10 },
            { areaId: null, minutes: 15 },
        ];
        const saved = await divide(auth, 'after_fajr', parts);
        expect(saved.status).toBe(200);
        expect(saved.body.data).toEqual({
            block: 'after_fajr',
            start: '10:00',
            parts,
        });

        const divided = await today(auth);
        expect(divided.recommendation).toMatchObject({
            mode: 'arrange',
            areaId: study,
        });
        expect(blockOf(divided, 'after_fajr')?.division).toEqual({
            start: '10:00',
            parts,
        });
        // The other blocks keep what the plan gave them.
        expect(blockOf(divided, 'after_dhuhr')).toEqual(
            blockOf(before, 'after_dhuhr'),
        );

        now = new Date('2026-12-16T09:12:00.000Z'); // the rest part
        expect((await today(auth)).recommendation).toBeNull();

        const removed = await request(server())
            .delete('/v1/dayparts/delete/after_fajr')
            .set('Authorization', auth);
        expect(removed.status).toBe(204);
        expect((await today(auth)).recommendation).toMatchObject({
            areaId: work,
        });
    });

    it('needs no plan, and cuts what passes the end of the block', async () => {
        const auth = await signUp();
        const work = await area(auth, 'Work');

        const saved = await divide(auth, 'after_dhuhr', [
            { areaId: work, minutes: 1440 },
        ]);
        const block = blockOf(await today(auth), 'after_dhuhr');
        expect(saved.body.data).toEqual({
            block: 'after_dhuhr',
            start: block?.start,
            parts: [{ areaId: work, minutes: block?.durationMinutes }],
        });
    });

    it('refuses a block that is over, a foreign area and a bad body', async () => {
        const auth = await signUp();
        const foreign = await area(await signUp(), 'Work');

        const over = await divide(auth, 'before_fajr', []);
        expect(over.status).toBe(422);
        expect(over.body).toMatchObject({
            module: 'dayparts',
            statusCodeKey: 'over',
        });
        const other = await divide(auth, 'after_dhuhr', [
            { areaId: foreign, minutes: 30 },
        ]);
        expect(other.status).toBe(404);
        for (const parts of [
            [{ areaId: null, minutes: 0 }],
            [{ areaId: null, minutes: 7.5 }],
            Array.from({ length: 13 }, () => ({ areaId: null, minutes: 5 })),
        ]) {
            expect((await divide(auth, 'after_dhuhr', parts)).status).toBe(422);
        }
        expect((await divide(auth, 'noon', [])).status).toBe(422);
    });

    it('divides a later day of this week: the Week shows it, today keeps its own', async () => {
        const auth = await signUp();
        const work = await area(auth, 'Work');
        const study = await area(auth, 'Study');
        await plan(auth, [{ areaId: work, points: 9 }], 'arrange');
        const put = (date: string) =>
            request(server())
                .put('/v1/dayparts/update/after_dhuhr')
                .set('Authorization', auth)
                .send({ date, parts: [{ areaId: study, minutes: 30 }] });
        const block = async (date: string) => {
            const response = await request(server())
                .get('/v1/weeks/get/2026-12-14')
                .set('Authorization', auth);

            return WeeksSchema.parse(response.body.data)
                .days.find(day => day.date === date)
                ?.blocks.find(({ name }) => name === 'after_dhuhr');
        };

        expect((await put('2026-12-18')).status).toBe(200);
        expect(await block('2026-12-18')).toMatchObject({
            areaId: work,
            division: { parts: [{ areaId: study, minutes: 30 }] },
        });
        expect(await block('2026-12-16')).toMatchObject({
            areaId: work,
            division: null,
        });

        expect((await put('2026-12-15')).status).toBe(422);
        expect((await put('2026-12-21')).status).toBe(404);
        expect((await put('friday')).status).toBe(422);

        const removed = await request(server())
            .delete('/v1/dayparts/delete/after_dhuhr?date=2026-12-18')
            .set('Authorization', auth);
        expect(removed.status).toBe(204);
        expect((await block('2026-12-18'))?.division).toBeNull();
    });
});
