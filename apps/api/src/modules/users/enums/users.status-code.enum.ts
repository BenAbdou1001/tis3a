/**
 * Status codes raised by the `users` module.
 * @public
 */
export enum EnumUsersStatusCodeError {
    notFound = 51000,
    emailTaken = 51001,
    googleEmailUnverified = 51002,
    settingsIncomplete = 51003,
    emailUnverified = 51004,
    avatarInvalid = 51005,
}
