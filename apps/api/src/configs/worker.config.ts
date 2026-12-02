import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IWorkerConfig {
    enabled: boolean;
}

export default registerAs('worker', (): IWorkerConfig => {
    const env = AppEnvSchema.parse(process.env);

    return { enabled: env.WORKERS_ENABLED };
});
