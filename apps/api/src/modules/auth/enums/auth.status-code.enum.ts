/**
 * Status codes raised by the `auth` module.
 * @public
 */
export enum EnumAuthStatusCodeError {
    invalidCredentials = 51100,
    refreshInvalid = 51101,
    refreshReused = 51102,
    useGoogle = 51105,
    tooManyAttempts = 51106,
}
