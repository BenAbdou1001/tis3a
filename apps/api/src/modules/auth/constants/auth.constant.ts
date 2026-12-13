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

/**
 * Cookie holding `state.verifier` during the Google redirect.
 * @public
 */
export const AuthOauthCookie = 'tis3a_oauth';

/**
 * Cookie path of the Google redirect state.
 * @public
 */
export const AuthOauthCookiePath = '/v1/auth/google';

/**
 * Lifetime of the Google redirect state in milliseconds.
 * @public
 */
export const AuthOauthTtlMs = 10 * 60 * 1000;
