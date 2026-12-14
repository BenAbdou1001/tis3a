import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IGeocodingConfig {
    baseUrl: string;
    /** Sent on every request: Nominatim refuses anonymous clients. */
    userAgent: string;
    timeoutMs: number;
}

export default registerAs('geocoding', (): IGeocodingConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        baseUrl: env.NOMINATIM_BASE_URL.replace(/\/+$/, ''),
        userAgent: env.NOMINATIM_USER_AGENT ?? 'tis3a-dev/0.1 (development)',
        timeoutMs: 5000,
    };
});
