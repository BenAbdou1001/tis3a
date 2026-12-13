import { AppEnvSchema } from '@app/dtos/app.env.dto';

describe('AppEnvSchema', () => {
    const validBase = {
        NODE_ENV: 'development' as const,
        DATABASE_URL: 'postgres://user:pass@localhost:5432/tis3a',
    };

    it('rejects a missing NODE_ENV', () => {
        expect(() => AppEnvSchema.parse({ DATABASE_URL: 'x' })).toThrow();
    });

    it('parses development with the documented defaults', () => {
        expect(AppEnvSchema.parse(validBase)).toMatchObject({
            PORT: 4000,
            EMAIL_PROVIDER: 'log',
        });
    });

    it('treats SENTRY_DSN as optional, blank as unset, and rejects a non-URL', () => {
        expect(AppEnvSchema.parse(validBase).SENTRY_DSN).toBeUndefined();
        expect(
            AppEnvSchema.parse({ ...validBase, SENTRY_DSN: '' }).SENTRY_DSN,
        ).toBeUndefined();
        expect(
            AppEnvSchema.parse({
                ...validBase,
                SENTRY_DSN: 'https://key@o0.ingest.sentry.io/1',
            }).SENTRY_DSN,
        ).toBe('https://key@o0.ingest.sentry.io/1');
        expect(() =>
            AppEnvSchema.parse({ ...validBase, SENTRY_DSN: 'nope' }),
        ).toThrow();
    });

    it('treats blank optional variables like unset ones', () => {
        expect(
            AppEnvSchema.parse({ ...validBase, EMAIL_FROM: '' }).EMAIL_FROM,
        ).toBeUndefined();
    });

    it('requires SECRETS_ENCRYPTION_KEY in production', () => {
        expect(() =>
            AppEnvSchema.parse({ ...validBase, NODE_ENV: 'production' }),
        ).toThrow('SECRETS_ENCRYPTION_KEY is required');
    });

    it('requires JWT_SECRET in production and defaults the token settings', () => {
        expect(() =>
            AppEnvSchema.parse({
                ...validBase,
                NODE_ENV: 'production',
                SECRETS_ENCRYPTION_KEY: 'a'.repeat(64),
            }),
        ).toThrow('JWT_SECRET is required');
        const env = AppEnvSchema.parse(validBase);

        expect(env.JWT_ACCESS_TTL).toBe(900);
        expect(env.JWT_REFRESH_TTL).toBe(2592000);
        expect(env.API_ORIGIN).toBe('http://localhost:4000');
    });

    it('rejects a short JWT_SECRET', () => {
        expect(() =>
            AppEnvSchema.parse({ ...validBase, JWT_SECRET: 'short' }),
        ).toThrow();
    });

    it('rejects a malformed SECRETS_ENCRYPTION_KEY', () => {
        expect(() =>
            AppEnvSchema.parse({
                ...validBase,
                SECRETS_ENCRYPTION_KEY: 'nothex',
            }),
        ).toThrow('64-character hex');
    });

    it('validates each email provider on its own variables', () => {
        expect(() =>
            AppEnvSchema.parse({ ...validBase, EMAIL_PROVIDER: 'http' }),
        ).toThrow('EMAIL_HTTP_API_KEY is required');
        expect(() =>
            AppEnvSchema.parse({ ...validBase, EMAIL_PROVIDER: 'smtp' }),
        ).toThrow('EMAIL_SMTP_HOST is required');
    });
});
