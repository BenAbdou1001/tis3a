import { z } from 'zod';

/** An unset variable and an empty one (as compose passes it) mean the same. */
const optionalText = z.preprocess(
    value => (value === '' ? undefined : value),
    z.string().min(1).optional(),
);

/**
 * Validates the process environment.
 * @public
 */
export const AppEnvSchema = z
    .object({
        NODE_ENV: z.enum(['development', 'test', 'production']),
        PORT: z.coerce.number().int().positive().default(4000),
        DATABASE_URL: z.string().min(1),
        // Browser origin of apps/web (CORS)
        WEB_ORIGIN: z.url().default('http://localhost:3000'),
        // Public origin of this API (Google redirect URI)
        API_ORIGIN: z.url().default('http://localhost:4000'),
        // Reverse-proxy hops to trust for the client IP (0 = none, 1 = one proxy in front)
        TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),

        // Error reporting: unset = Sentry stays off and nothing is sent
        SENTRY_DSN: z.preprocess(
            value => (value === '' ? undefined : value),
            z.url().optional(),
        ),

        // Account deletion asks PostHog to forget the user (FR-05): both set, or both unset = nothing is sent
        POSTHOG_PERSONAL_API_KEY: optionalText,
        POSTHOG_PROJECT_ID: optionalText,
        // PostHog app host of that project (EU by default; https://us.posthog.com for a US Cloud project)
        POSTHOG_HOST: z.preprocess(
            value => (value === '' ? undefined : value),
            z.url().default('https://eu.posthog.com'),
        ),

        // Secrets encryption (AES-256-GCM key as 64 hex characters)
        SECRETS_ENCRYPTION_KEY: z
            .string()
            .regex(
                /^[0-9a-fA-F]{64}$/,
                'SECRETS_ENCRYPTION_KEY must be a 64-character hex string',
            )
            .optional(),

        // Tokens: HS256 secret (required in production), lifetimes in seconds
        JWT_SECRET: z.preprocess(
            value => (value === '' ? undefined : value),
            z.string().min(32).optional(),
        ),
        JWT_ACCESS_TTL: z.coerce.number().int().positive().default(900),
        JWT_REFRESH_TTL: z.coerce.number().int().positive().default(2592000),

        // Google sign-in: every configured client id is an accepted audience
        GOOGLE_WEB_CLIENT_ID: optionalText,
        GOOGLE_WEB_CLIENT_SECRET: optionalText,
        GOOGLE_IOS_CLIENT_ID: optionalText,
        GOOGLE_ANDROID_CLIENT_ID: optionalText,

        // Geocoding (Nominatim). Its usage policy needs a User-Agent that identifies the app and a contact.
        NOMINATIM_BASE_URL: z
            .url()
            .default('https://nominatim.openstreetmap.org'),
        NOMINATIM_USER_AGENT: optionalText,

        // Push kit: Web Push needs the three VAPID values together; Expo's access token is optional
        VAPID_PUBLIC_KEY: optionalText,
        VAPID_PRIVATE_KEY: optionalText,
        VAPID_SUBJECT: optionalText,
        EXPO_ACCESS_TOKEN: optionalText,

        // Share links (closes): HMAC-SHA256 key of the 15-minute image links (required in production)
        SHARE_URL_SECRET: z.preprocess(
            value => (value === '' ? undefined : value),
            z.string().min(32).optional(),
        ),

        // Background workers
        WORKERS_ENABLED: z
            .union([z.boolean(), z.string()])
            .transform(v =>
                typeof v === 'boolean' ? v : v !== 'false' && v !== '0',
            )
            .default(true),

        // Email: EMAIL_PROVIDER picks one sender; each validates its own variables below.
        EMAIL_PROVIDER: z.enum(['log', 'http', 'smtp']).default('log'),
        EMAIL_FROM: optionalText,
        EMAIL_HTTP_API_KEY: optionalText,
        EMAIL_HTTP_BASE_URL: optionalText,
        EMAIL_SMTP_HOST: optionalText,
        EMAIL_SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
        EMAIL_SMTP_TLS: z.enum(['tls', 'starttls', 'none']).default('starttls'),
        EMAIL_SMTP_USER: optionalText,
        EMAIL_SMTP_PASSWORD: optionalText,
    })
    .superRefine((data, ctx) => {
        const requireVars = (
            names: (keyof typeof data)[],
            why: string,
        ): void => {
            for (const name of names) {
                if (!data[name]) {
                    ctx.addIssue({
                        code: 'custom',
                        path: [name],
                        message: `${String(name)} is required ${why}`,
                    });
                }
            }
        };
        if (data.EMAIL_PROVIDER === 'http') {
            requireVars(
                ['EMAIL_HTTP_API_KEY', 'EMAIL_HTTP_BASE_URL', 'EMAIL_FROM'],
                'when EMAIL_PROVIDER=http',
            );
        }
        if (data.EMAIL_PROVIDER === 'smtp') {
            requireVars(
                ['EMAIL_SMTP_HOST', 'EMAIL_FROM'],
                'when EMAIL_PROVIDER=smtp',
            );
            if (data.EMAIL_SMTP_USER && !data.EMAIL_SMTP_PASSWORD) {
                requireVars(['EMAIL_SMTP_PASSWORD'], 'with EMAIL_SMTP_USER');
            }
            if (data.EMAIL_SMTP_PASSWORD && !data.EMAIL_SMTP_USER) {
                requireVars(['EMAIL_SMTP_USER'], 'with EMAIL_SMTP_PASSWORD');
            }
        }
        if (
            data.VAPID_PUBLIC_KEY ||
            data.VAPID_PRIVATE_KEY ||
            data.VAPID_SUBJECT
        ) {
            requireVars(
                ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'],
                'when any VAPID_* variable is set',
            );
        }
        if (data.POSTHOG_PERSONAL_API_KEY || data.POSTHOG_PROJECT_ID) {
            requireVars(
                ['POSTHOG_PERSONAL_API_KEY', 'POSTHOG_PROJECT_ID'],
                'when any POSTHOG_* variable is set',
            );
        }
        if (data.NODE_ENV !== 'development') {
            requireVars(['JWT_SECRET'], 'outside development');
        }
        if (data.NODE_ENV === 'production') {
            if (
                data.EMAIL_PROVIDER === 'smtp' &&
                data.EMAIL_SMTP_TLS === 'none'
            ) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['EMAIL_SMTP_TLS'],
                    message: 'EMAIL_SMTP_TLS=none is not allowed in production',
                });
            }
            requireVars(
                [
                    'SECRETS_ENCRYPTION_KEY',
                    'NOMINATIM_USER_AGENT',
                    'SHARE_URL_SECRET',
                ],
                'in production',
            );
        }
    });

/**
 * Validated environment variables, inferred from `AppEnvSchema`.
 * @public
 */
export type AppEnvDto = z.infer<typeof AppEnvSchema>;
