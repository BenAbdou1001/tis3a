import { Test } from '@nestjs/testing';

describe('AppModule in production', () => {
    const saved = { ...process.env };

    afterAll(() => {
        process.env = saved;
    });

    it('exits with a clear error when EMAIL_PROVIDER=log', async () => {
        Object.assign(process.env, {
            NODE_ENV: 'production',
            DATABASE_URL: 'postgres://test:test@127.0.0.1:5999/test',
            SECRETS_ENCRYPTION_KEY:
                'abcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd',
            JWT_SECRET: 'prod_jwt_secret_0123456789abcdef0123456789abcdef',
            NOMINATIM_USER_AGENT: 'tis3a-test/1.0 (test@example.com)',
            SHARE_URL_SECRET: 'prod_share_secret_0123456789abcdef0123456789',
            EMAIL_PROVIDER: 'log',
        });
        const { AppModule } = await import('@app/app.module');

        await expect(
            Test.createTestingModule({ imports: [AppModule] }).compile(),
        ).rejects.toThrow('Refusing to start in production');
    }, 30_000);
});
