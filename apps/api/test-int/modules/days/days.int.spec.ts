import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BLOCKS, PRAYERS } from '@tis3a/contracts';
import request from 'supertest';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('/v1/days (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    const server = () => app.getHttpServer();
    const algiers = {
        lat: 36.7,
        lng: 3.0,
        timezone: 'Africa/Algiers',
        city: 'Algiers',
        countryCode: 'DZ',
    };
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Days',
                client: 'mobile',
            });
        expect(response.status).toBe(201);

        return `Bearer ${response.body.data.tokens.accessToken as string}`;
    };
    const locate = async (auth: string, location: object = algiers) => {
        const response = await request(server())
            .put('/v1/me/settings')
            .set('Authorization', auth)
            .send({ location });
        expect(response.status).toBe(200);
    };
    const get = (auth: string, date: string) =>
        request(server())
            .get(`/v1/days/get/${date}`)
            .set('Authorization', auth);
    const range = (auth: string, from: string, to: string) =>
        request(server())
            .get('/v1/days/range')
            .query({ from, to })
            .set('Authorization', auth);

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

    it('follows the minutes of the mosque and the days off, once saved', async () => {
        const auth = await signUp();
        await locate(auth);
        const before = await get(auth, '2026-06-19');
        const saved = await request(server())
            .put('/v1/me/settings')
            .set('Authorization', auth)
            .send({
                prayerOffsets: {
                    fajr: 0,
                    dhuhr: 0,
                    asr: 0,
                    maghrib: 0,
                    isha: -3,
                },
                daysOff: [4],
            });

        const friday = await get(auth, '2026-06-19');

        expect(saved.body.data.settings).toMatchObject({
            prayerOffsets: { isha: -3 },
            daysOff: [4],
        });
        expect(
            Date.parse(before.body.data.prayers[4].at) -
                Date.parse(friday.body.data.prayers[4].at),
        ).toBe(3 * 60_000);
        expect(
            friday.body.data.blocks.every(
                ({ type }: { type: string }) => type === 'rest',
            ),
        ).toBe(true);
    });

    it('answers 401 without a token', async () => {
        expect(
            (await request(server()).get('/v1/days/get/2026-06-21')).status,
        ).toBe(401);
        expect(
            (
                await request(server()).get(
                    '/v1/days/range?from=2026-06-21&to=2026-06-21',
                )
            ).status,
        ).toBe(401);
    });

    it('answers settingsIncomplete for a user without a location', async () => {
        const response = await get(await signUp(), '2026-06-21');

        expect(response.status).toBe(422);
        expect(response.body).toMatchObject({
            module: 'users',
            statusCodeKey: 'settingsIncomplete',
        });
    });

    it('gives the five prayers and the ten blocks of a date', async () => {
        const auth = await signUp();
        await locate(auth);

        const response = await get(auth, '2026-06-21');

        expect(response.status).toBe(200);
        expect(response.body.data).toMatchObject({
            date: '2026-06-21',
            timezone: 'Africa/Algiers',
            adjusted: false,
        });
        expect(
            response.body.data.prayers.map((p: { name: string }) => p.name),
        ).toEqual([...PRAYERS]);
        expect(response.body.data.prayers[0].time).toMatch(/^\d{2}:\d{2}$/);
        expect(
            response.body.data.blocks.map((b: { name: string }) => b.name),
        ).toEqual([...BLOCKS]);
        expect(response.body.data.blocks[0]).toMatchObject({
            start: '00:00',
            type: 'rest',
        });
        expect(response.body.data.blocks.at(-1).end).toBe('24:00');
    });

    it('follows the block layout the user saved', async () => {
        const auth = await signUp();
        await locate(auth);
        await request(server())
            .put('/v1/blocks/settings')
            .set('Authorization', auth)
            .send({ blocks: BLOCKS.map(block => ({ block, type: 'focus' })) });

        const day = (await get(auth, '2026-06-21')).body.data;

        expect(
            day.blocks.every((b: { type: string }) => b.type === 'focus'),
        ).toBe(true);
    });

    it('gives a range of 7 days and refuses 43', async () => {
        const auth = await signUp();
        await locate(auth);

        const week = await range(auth, '2026-06-15', '2026-06-21');
        const tooLong = await range(auth, '2026-01-01', '2026-02-12');

        expect(week.status).toBe(200);
        expect(week.body.data.map((d: { date: string }) => d.date)).toEqual([
            '2026-06-15',
            '2026-06-16',
            '2026-06-17',
            '2026-06-18',
            '2026-06-19',
            '2026-06-20',
            '2026-06-21',
        ]);
        expect(tooLong.status).toBe(422);
        expect(tooLong.body).toMatchObject({
            module: 'days',
            statusCodeKey: 'rangeTooLong',
            statusCode: 51400,
        });
    });

    it('answers 422 request.validation for a bad date and a reversed range', async () => {
        const auth = await signUp();

        for (const response of [
            await get(auth, '2026-02-30'),
            await range(auth, '2026-06-22', '2026-06-21'),
            await range(auth, '2026-06-22', 'x'),
        ]) {
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
    });

    it("never uses another user's location or layout", async () => {
        const first = await signUp();
        const second = await signUp();
        await locate(first);
        await locate(second, {
            ...algiers,
            lat: 21.4,
            lng: 39.8,
            timezone: 'Asia/Riyadh',
            city: 'Makkah',
            countryCode: 'SA',
        });

        const a = (await get(first, '2026-06-21')).body.data;
        const b = (await get(second, '2026-06-21')).body.data;

        expect(a.timezone).toBe('Africa/Algiers');
        expect(b.timezone).toBe('Asia/Riyadh');
        expect(a.prayers).not.toEqual(b.prayers);
    });
});
