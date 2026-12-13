/**
 * Failed logins per email from one IP before that IP is locked out of the email for the window.
 * @public
 */
export const AuthLoginMaxFailures = 10;

/**
 * Failed logins per email from every IP together before the email is locked for the window.
 * @public
 */
export const AuthLoginMaxFailuresPerEmail = 50;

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
