/**
 * FR-03: three exports per hour. Per IP, like every throttler here: the throttler guard runs before the auth guard.
 * @public
 */
export const AccountExportThrottle = {
    default: { limit: 3, ttl: 3_600_000 },
};
