import analyticsConfig from '@configs/analytics.config';
import appConfig from '@configs/app.config';
import databaseConfig from '@configs/database.config';
import emailConfig from '@configs/email.config';
import geocodingConfig from '@configs/geocoding.config';
import pushConfig from '@configs/push.config';
import secretConfig from '@configs/secret.config';
import shareConfig from '@configs/share.config';
import tokenConfig from '@configs/token.config';
import workerConfig from '@configs/worker.config';

export const Configs = [
    appConfig,
    databaseConfig,
    secretConfig,
    workerConfig,
    emailConfig,
    tokenConfig,
    geocodingConfig,
    pushConfig,
    shareConfig,
    analyticsConfig,
];
