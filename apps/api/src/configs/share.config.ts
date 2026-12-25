import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IShareConfig {
    /** Public origin of this API: share links are absolute. */
    apiOrigin: string;
    /** The web app's address as the share card writes it, without the protocol. */
    address: string;
    /** HMAC-SHA256 key of the share links. */
    secret: string;
}

export default registerAs('share', (): IShareConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        apiOrigin: env.API_ORIGIN,
        address: new URL(env.WEB_ORIGIN).host,
        secret:
            env.SHARE_URL_SECRET ??
            'development-only-share-secret-change-me-0123456789',
    };
});
