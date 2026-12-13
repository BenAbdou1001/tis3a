import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface ITokenConfig {
    apiOrigin: string;
    jwtSecret: string;
    accessTtl: number;
    refreshTtl: number;
    google: {
        webClientId?: string;
        webClientSecret?: string;
        /** Every configured client id is an accepted ID-token audience. */
        audiences: string[];
    };
}

export default registerAs('token', (): ITokenConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        apiOrigin: env.API_ORIGIN,
        jwtSecret:
            env.JWT_SECRET ??
            'development-only-jwt-secret-change-me-0123456789',
        accessTtl: env.JWT_ACCESS_TTL,
        refreshTtl: env.JWT_REFRESH_TTL,
        google: {
            webClientId: env.GOOGLE_WEB_CLIENT_ID,
            webClientSecret: env.GOOGLE_WEB_CLIENT_SECRET,
            audiences: [
                env.GOOGLE_WEB_CLIENT_ID,
                env.GOOGLE_IOS_CLIENT_ID,
                env.GOOGLE_ANDROID_CLIENT_ID,
            ].filter((id): id is string => Boolean(id)),
        },
    };
});
