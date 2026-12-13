/**
 * Route metadata key set by `@AppPublic()`.
 * @public
 */
export const AppPublicMetaKey = 'AppPublicMetaKey';

/**
 * Route metadata key set by `@AppPermission()`.
 * @public
 */
export const AppPermissionMetaKey = 'AppPermissionMetaKey';

/**
 * Access-token cookie of the web client.
 * @public
 */
export const AppAccessCookie = 'tis3a_at';

/**
 * Refresh-token cookie of the web client.
 * @public
 */
export const AppRefreshCookie = 'tis3a_rt';

/**
 * Readable CSRF cookie of the web client.
 * @public
 */
export const AppCsrfCookie = 'tis3a_csrf';

/**
 * Header that must echo the CSRF cookie on cookie-authenticated mutations.
 * @public
 */
export const AppCsrfHeader = 'x-csrf-token';
