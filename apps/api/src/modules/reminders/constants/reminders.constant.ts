/**
 * A subscription that fails this many times in a row is deleted.
 * @public
 */
export const RemindersMaxConsecutiveFailures = 5;

/**
 * Longest user agent kept with a subscription.
 * @public
 */
export const RemindersUserAgentMaxLength = 255;

/**
 * Hosts the server may post web push to (FCM, Mozilla, Apple, Microsoft): a host matches exactly or as a subdomain.
 * @public
 */
export const RemindersPushHosts = [
    'fcm.googleapis.com',
    'updates.push.services.mozilla.com',
    'push.apple.com',
    'notify.windows.com',
];
