// Keys whose value is never sent: emails, tokens, cookies, notes, task titles, coordinates (NFR-12).
const SENSITIVE_KEY =
    /e-?mail|token|authorization|cookie|password|secret|note|title|^lat$|^lng$|^lon$|latitude|longitude|coord/i;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const BEARER = /\bBearer\s+[\w.~+/=-]+/gi;
const JWT = /\beyJ[\w-]+\.[\w-]+\.[\w-]*/g;
// Database driver errors dump the bound values after 'params:' (titles, notes, coordinates).
const QUERY_PARAMS = /\bparams:[\s\S]*/g;
const REDACTED = '[redacted]';
const MAX_DEPTH = 8;

/** Redacts sensitive keys and email/token-looking strings, at any depth. Never mutates its input. */
export function scrubValue(value: unknown, depth = 0): unknown {
    if (typeof value === 'string') {
        return value
            .replace(EMAIL, REDACTED)
            .replace(BEARER, REDACTED)
            .replace(JWT, REDACTED)
            .replace(QUERY_PARAMS, `params: ${REDACTED}`);
    }
    if (value === null || typeof value !== 'object') {
        return value;
    }
    if (depth >= MAX_DEPTH) {
        return REDACTED;
    }
    if (Array.isArray(value)) {
        return value.map(item => scrubValue(item, depth + 1));
    }
    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
            key,
            SENSITIVE_KEY.test(key) ? REDACTED : scrubValue(item, depth + 1),
        ]),
    );
}

/** `beforeSend` for Sentry: scrubs the event and drops the user, request body, cookies and query string. */
export function scrubSentryEvent<T extends object>(event: T): T {
    const scrubbed = scrubValue(event) as Record<string, unknown>;
    delete scrubbed.user;
    const request = scrubbed.request as Record<string, unknown> | undefined;
    if (request) {
        delete request.data;
        delete request.cookies;
        delete request.query_string;
        if (typeof request.url === 'string') {
            // A share link carries its signed token in the path.
            request.url = request.url
                .split('?')[0]
                .replace(/\/v1\/share\/[^/]+$/, '/v1/share/[redacted]');
        }
    }
    return scrubbed as T;
}

/** `beforeBreadcrumb` for Sentry: drops clicks, input and console output (they can carry titles and notes), scrubs the rest. */
export function scrubBreadcrumb<T extends { category?: string }>(
    breadcrumb: T,
): T | null {
    const category = breadcrumb.category ?? '';
    if (category === 'console' || category.startsWith('ui.')) {
        return null;
    }
    return scrubValue(breadcrumb) as T;
}
