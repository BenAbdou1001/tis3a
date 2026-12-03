import * as Sentry from '@sentry/nestjs';
import {
    scrubBreadcrumb,
    scrubSentryEvent,
} from '@common/observability/utils/observability.scrub.util';

/** Starts Sentry. Without a DSN nothing starts and nothing is ever sent. */
export function initSentry(dsn: string | undefined, environment: string): void {
    if (!dsn) {
        return;
    }
    Sentry.init({
        dsn,
        environment,
        tracesSampleRate: 0,
        beforeSend: scrubSentryEvent,
        beforeBreadcrumb: scrubBreadcrumb,
    });
}

/** Reports a server error tagged with its request id. A no-op while Sentry is not started. */
export function captureServerError(
    error: unknown,
    requestId: string | undefined,
): void {
    Sentry.withScope(scope => {
        if (requestId) {
            scope.setTag('request_id', requestId);
        }
        Sentry.captureException(error);
    });
}

/** The request id the request-log middleware put on the response, if any. */
export function requestIdOf(response: {
    getHeader?: (name: string) => unknown;
}): string | undefined {
    const id = response.getHeader?.('x-request-id');
    return typeof id === 'string' ? id : undefined;
}

/** Error metadata with the request id added, so a failed call can be traced to its log line. */
export function withRequestId(
    metadata: Record<string, unknown> | undefined,
    response: { getHeader?: (name: string) => unknown },
): Record<string, unknown> {
    return { ...metadata, requestId: requestIdOf(response) };
}
