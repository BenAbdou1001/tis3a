/**
 * Failed logins per email before the account is locked for the window.
 * @public
 */
export const AuthLoginMaxFailures = 10;

/**
 * Length of the failed-login window in milliseconds.
 * @public
 */
export const AuthLoginWindowMs = 15 * 60 * 1000;

/**
 * Failure counters kept in memory before expired ones are dropped.
 * @public
 */
export const AuthLoginTrackedMax = 10_000;

/**
 * Cookie path of the refresh token.
 * @public
 */
export const AuthRefreshCookiePath = '/v1/auth';
