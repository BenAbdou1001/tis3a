/**
 * `iss` claim of every access token.
 * @public
 */
export const TokenIssuer = 'tis3a-api';

/**
 * Provider token of the Google JWKS key resolver (overridden in tests).
 * @public
 */
export const TokenGoogleJwksToken = 'TokenGoogleJwksToken';

/**
 * Google authorization endpoint.
 * @public
 */
export const TokenGoogleAuthUrl =
    'https://accounts.google.com/o/oauth2/v2/auth';

/**
 * Google code-exchange endpoint.
 * @public
 */
export const TokenGoogleTokenUrl = 'https://oauth2.googleapis.com/token';

/**
 * Google signing keys.
 * @public
 */
export const TokenGoogleJwksUrl = 'https://www.googleapis.com/oauth2/v3/certs';

/**
 * Accepted `iss` values of a Google ID token.
 * @public
 */
export const TokenGoogleIssuers = [
    'https://accounts.google.com',
    'accounts.google.com',
];

/**
 * Timeout of every call to Google.
 * @public
 */
export const TokenGoogleTimeoutMs = 10_000;

/**
 * Redirect path registered with Google.
 * @public
 */
export const TokenGoogleCallbackPath = '/v1/auth/google/callback';
