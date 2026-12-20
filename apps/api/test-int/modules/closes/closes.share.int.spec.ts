import { randomUUID } from 'node:crypto';
import { VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { ClosesShareResponseSchema } from '@modules/closes/dtos/response/closes.share.response.dto';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('Share the day: /v1/closes/share and /v1/share (HTTP + PostgreSQL)', () => {
    let app: INestApplication;
    // Saturday 19 December 2026, 21:00 in Algiers (UTC+1): after Isha.
    const evening = new Date('2026-12-19T20:00:00.000Z');
    let now = evening;
    const server = () => app.getHttpServer();
    const signUp = async () => {
        const response = await request(server())
            .post('/v1/auth/register')
            .send({
                email: `${randomUUID()}@example.com`,
                password: 'correct-horse-battery',
                displayName: 'Share',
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
    const closed = async () => {
        const auth = await signUp();
        const response = await request(server())
            .post('/v1/closes/create')
            .set('Authorization', auth)
            .send({ date: '2026-12-19', mode: 'share', note: 'يوم هادئ' });
        expect(response.status).toBe(201);

        return { auth, closeId: response.body.data.id as string };
    };
    const share = (auth: string, closeId: string, body: object) =>
        request(server())
            .post(`/v1/closes/share/${closeId}`)
            .set('Authorization', auth)
            .send(body);
    const ready = async (auth: string, closeId: string, format = 'story') => {
        const response = await share(auth, closeId, { format });
        expect(response.status).toBe(200);
        const data = ClosesShareResponseSchema.parse(response.body.data);
        if (data.status !== 'ready') {
            throw new Error('the image is still pending');
        }

        return data;
    };
    const image = (url: string) => request(server()).get(new URL(url).pathname);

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
        // The first render of a process starts satori's WASM engine; keep it out of the 2 s wait under test.
        const { RenderService } =
            await import('@common/render/services/render.service');
        await app.get(RenderService).cardSvg({
            format: 'post',
            date: '2026-12-19',
            prayers: [],
            sessions: [],
            minutes: 0,
            sessionCount: 0,
            streak: null,
            note: null,
        });
    }, 60_000);

    afterAll(async () => {
        await app?.close();
    });

    beforeEach(() => {
        now = evening;
    });

    it('answers 401 for a share without a token', async () => {
        expect(
            (await request(server()).post(`/v1/closes/share/${randomUUID()}`))
                .status,
        ).toBe(401);
    });

    it('renders a story, signs a 15-minute link and serves the PNG through it, reusing the image on a second request', async () => {
        const { auth, closeId } = await closed();

        const first = await ready(auth, closeId);

        expect(first.url).toMatch(
            /^http:\/\/localhost:4000\/v1\/share\/[\w.-]+\.png$/,
        );
        expect(first.expiresAt).toBe('2026-12-19T20:15:00.000Z');
        const response = await image(first.url);
        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toBe('image/png');
        expect(response.headers['cache-control']).toBe('private, max-age=900');
        const png = response.body as Buffer;
        expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
            1080, 1920,
        ]);
        expect(png.length).toBeLessThan(1.5 * 1024 * 1024);

        const second = await ready(auth, closeId);
        expect(second.url.split('.')[0]).toBe(first.url.split('.')[0]);
        const post = await ready(auth, closeId, 'post');
        expect(post.url.split('.')[0]).not.toBe(first.url.split('.')[0]);
    });

    it('answers 404 for a tampered or an expired link', async () => {
        const { auth, closeId } = await closed();
        const { url } = await ready(auth, closeId);
        const tampered = url.replace(/(.)\.png$/, (_, last: string) =>
            last === 'A' ? 'B.png' : 'A.png',
        );

        const forged = await image(tampered);
        expect(forged.status).toBe(404);
        expect(forged.body).toMatchObject({
            module: 'closes',
            statusCodeKey: 'notFound',
        });

        now = new Date('2026-12-19T20:15:00.000Z');
        expect((await image(url)).status).toBe(404);
        expect((await image('http://localhost/v1/share/x.png')).status).toBe(
            404,
        );
    });

    it('refuses invalid input with 422 request.validation', async () => {
        const { auth, closeId } = await closed();

        for (const [id, body] of [
            [closeId, { format: 'square' }],
            [closeId, {}],
            [closeId, { format: 'story', extra: true }],
            ['not-a-uuid', { format: 'story' }],
        ] as const) {
            const response = await share(auth, id, body);
            expect(response.status).toBe(422);
            expect(response.body).toMatchObject({
                module: 'request',
                statusCodeKey: 'validation',
            });
        }
    });

    it("never shares another user's close", async () => {
        const { closeId } = await closed();
        const other = await signUp();

        const response = await share(other, closeId, { format: 'story' });

        expect(response.status).toBe(404);
        expect(response.body.statusCodeKey).toBe('notFound');
    });
});
