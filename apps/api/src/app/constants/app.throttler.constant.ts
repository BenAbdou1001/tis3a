import type { ExecutionContext } from '@nestjs/common';
import { normalizeIp } from '@nestjs/throttler';
import type { ThrottlerOptions } from '@nestjs/throttler';
import { AppPublicMetaKey } from '@app/constants/app.constant';

/**
 * Named throttler policies, registered globally in `AppModule` (NFR-10).
 * `default` guards every route, 200/min per route and per signed-in user (per IP when signed out);
 * `public` is the stricter policy and only applies to routes marked `@AppPublic()`.
 * Storage is in memory: one API instance at MVP (D-05).
 * @public
 */
export const AppThrottlers: ThrottlerOptions[] = [
    {
        name: 'default',
        ttl: 60000,
        limit: 200,
        // AppAuthGuard runs first and sets `user`: two users behind one IP get separate budgets.
        getTracker: (req: Record<string, unknown>): string => {
            const { ip, user } = req as { ip?: string; user?: { id: string } };
            if (user) {
                return `user:${user.id}`;
            }
            return ip ? normalizeIp(ip) : 'unknown';
        },
    },
    {
        name: 'public',
        ttl: 60000,
        limit: 30,
        // Per IP and per form: a slug route gets its own budget per caller.
        // normalizeIp groups an IPv6 /64, as the default tracker does.
        getTracker: (req: Record<string, unknown>): string => {
            const { ip, params } = req as {
                ip?: string;
                params?: Record<string, string>;
            };
            const tracker = ip ? normalizeIp(ip) : 'unknown';
            return params?.slug ? `${tracker}:${params.slug}` : tracker;
        },
        skipIf: (context: ExecutionContext): boolean =>
            !(
                Reflect.getMetadata(AppPublicMetaKey, context.getHandler()) ??
                Reflect.getMetadata(AppPublicMetaKey, context.getClass())
            ),
    },
];
