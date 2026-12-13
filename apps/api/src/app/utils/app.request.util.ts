import { timingSafeEqual } from 'node:crypto';

/** Parses a `Cookie` header into name/value pairs (first occurrence wins). */
export function parseCookies(
    header: string | string[] | undefined,
): Record<string, string> {
    const cookies: Record<string, string> = {};
    const raw = Array.isArray(header) ? header.join(';') : (header ?? '');
    for (const part of raw.split(';')) {
        const index = part.indexOf('=');
        const name = part.slice(0, index).trim();
        if (index < 1 || !name || name in cookies) {
            continue;
        }
        const value = part.slice(index + 1).trim();
        try {
            cookies[name] = decodeURIComponent(value);
        } catch {
            cookies[name] = value;
        }
    }

    return cookies;
}

/** Returns the token of an `Authorization: Bearer <token>` header, if any. */
export function parseBearer(
    header: string | string[] | undefined,
): string | undefined {
    const value = Array.isArray(header) ? header[0] : header;
    const match = /^Bearer +(\S+)$/i.exec(value ?? '');

    return match?.[1];
}

/** Constant-time string equality; empty or missing values never match. */
export function safeEqual(
    a: string | string[] | undefined,
    b: string | undefined,
): boolean {
    if (typeof a !== 'string' || !b || a.length !== b.length) {
        return false;
    }

    return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
