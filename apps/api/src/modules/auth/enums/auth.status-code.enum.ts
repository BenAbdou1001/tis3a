/**
 * Status codes raised by the `auth` module.
 * @public
 */
export enum EnumAuthStatusCodeError {
    invalidCredentials = 51100,
    refreshInvalid = 51101,
    refreshReused = 51102,
    tokenInvalid = 51104,
    useGoogle = 51105,
    tooManyAttempts = 51106,
    passwordIncorrect = 51107,
}
