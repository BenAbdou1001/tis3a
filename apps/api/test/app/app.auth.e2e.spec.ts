import { Controller, Get, Post, VersioningType } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppUser } from '@app/decorators/app.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';

@Controller({ path: 'probe', version: '1' })
class ProbeController {
    @Get()
    read(@AppUser() user: IAppRequestUser): { id: string } {
        return { id: user.id };
    }

    @Post()
    write(@AppUser() user: IAppRequestUser): { id: string } {
        return { id: user.id };
    }
}

describe('Authenticated guard (booted app)', () => {
    let app: INestApplication;
    let token: string;

    beforeAll(async () => {
        process.env.NODE_ENV = 'test';
        process.env.DATABASE_URL = 'postgres://test:test@127.0.0.1:5999/test';
        process.env.JWT_SECRET =
            'test_jwt_secret_0123456789abcdef0123456789abcdef';

        const { AppModule } = await import('@app/app.module');
        const { TokenService } =
            await import('@common/token/services/token.service');
        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
            controllers: [ProbeController],
        }).compile();
        app = moduleRef.createNestApplication();
        app.enableVersioning({ type: VersioningType.URI });
        await app.init();
        token = await moduleRef.get(TokenService).signAccessToken('user-1');
    });

    afterAll(async () => {
        await app.close();
    });

    it('answers 401 without a token and with a forged one', async () => {
        const server = app.getHttpServer();

        expect((await request(server).get('/v1/probe')).status).toBe(401);
        const forged = await request(server)
            .get('/v1/probe')
            .set('authorization', 'Bearer a.b.c');
        expect(forged.status).toBe(401);
        expect(forged.body.module).toBe('token');
    });

    it('answers a bearer request for the token owner, POST included, without CSRF', async () => {
        const response = await request(app.getHttpServer())
            .post('/v1/probe')
            .set('authorization', `Bearer ${token}`);

        expect(response.status).toBe(201);
        expect(response.body).toEqual({ id: 'user-1' });
    });

    it('answers a cookie POST 403 without the CSRF header and 201 with it', async () => {
        const cookie = `tis3a_at=${token}; tis3a_csrf=csrf-value`;
        const server = app.getHttpServer();

        expect(
            (await request(server).get('/v1/probe').set('cookie', cookie))
                .status,
        ).toBe(200);
        const refused = await request(server)
            .post('/v1/probe')
            .set('cookie', cookie);
        expect(refused.status).toBe(403);
        const accepted = await request(server)
            .post('/v1/probe')
            .set('cookie', cookie)
            .set('x-csrf-token', 'csrf-value');
        expect(accepted.status).toBe(201);
    });
});
