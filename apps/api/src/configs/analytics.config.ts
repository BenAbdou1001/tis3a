import { registerAs } from '@nestjs/config';
import { AppEnvSchema } from '@app/dtos/app.env.dto';

export interface IAnalyticsConfig {
    /** PostHog personal API key with person write access; unset = nothing is sent. */
    posthogApiKey?: string;
    /** PostHog project of the web and mobile clients. */
    posthogProjectId?: string;
    /** PostHog app host of that project (EU or US Cloud). */
    posthogHost: string;
}

export default registerAs('analytics', (): IAnalyticsConfig => {
    const env = AppEnvSchema.parse(process.env);

    return {
        posthogApiKey: env.POSTHOG_PERSONAL_API_KEY,
        posthogProjectId: env.POSTHOG_PROJECT_ID,
        posthogHost: env.POSTHOG_HOST,
    };
});
