import type { NestExpressApplication } from '@nestjs/platform-express';
import { createRequestLogMiddleware } from '@common/observability/middlewares/observability.request-log.middleware';
import { initSentry } from '@common/observability/utils/observability.sentry.util';

/** Starts Sentry (only with a DSN) and logs one JSON line per request. Quiet under test. */
export function setupObservability(
    app: NestExpressApplication,
    options: { sentryDsn?: string; env: string },
): void {
    initSentry(options.sentryDsn, options.env);
    if (options.env !== 'test') {
        app.use(
            createRequestLogMiddleware(line => {
                process.stdout.write(`${line}\n`);
            }),
        );
    }
}
