import { createHash, randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const REQUEST_ID = /^[\w-]{8,64}$/;
// Probes fire every few seconds; logging them would drown the real traffic.
const UnloggedPaths = new Set(['/v1/healthz', '/v1/readyz']);

/**
 * One JSON line per request: method, route template (never the raw URL, so ids do not leak), status, duration in ms,
 * a hash of the user id and the request id. Also sets `x-request-id` on the response.
 */
export function createRequestLogMiddleware(write: (line: string) => void) {
    return (req: Request, res: Response, next: NextFunction): void => {
        const incoming = req.headers['x-request-id'];
        const requestId =
            typeof incoming === 'string' && REQUEST_ID.test(incoming)
                ? incoming
                : randomUUID();
        res.setHeader('x-request-id', requestId);
        if (UnloggedPaths.has(req.path)) {
            next();
            return;
        }
        const start = process.hrtime.bigint();
        res.on('finish', () => {
            const userId = (req as { user?: { id?: string } }).user?.id;
            const route = req.route as { path?: string } | undefined;
            write(
                JSON.stringify({
                    method: req.method,
                    route: route?.path
                        ? `${req.baseUrl}${route.path}`
                        : 'unmatched',
                    status: res.statusCode,
                    durationMs:
                        Math.round(
                            Number(process.hrtime.bigint() - start) / 1e5,
                        ) / 10,
                    userIdHash: userId
                        ? createHash('sha256')
                              .update(userId)
                              .digest('hex')
                              .slice(0, 16)
                        : null,
                    requestId,
                }),
            );
        });
        next();
    };
}
