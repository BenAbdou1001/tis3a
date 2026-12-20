import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IShareConfig {
    /** Public origin of this API: share links are absolute. */
    apiOrigin: string;
    /** HMAC-SHA256 key of the share links. */
    secret: string;
}

export default registerAs('share', (): IShareConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        apiOrigin: env.API_ORIGIN,
        secret:
            env.SHARE_URL_SECRET ??
            'development-only-share-secret-change-me-0123456789',
    };
});
