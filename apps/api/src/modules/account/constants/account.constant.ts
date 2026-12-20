/**
 * FR-03: three exports per hour, per signed-in user (the `default` policy's tracker).
 * @public
 */
export const AccountExportThrottle = {
    default: { limit: 3, ttl: 3_600_000 },
};
