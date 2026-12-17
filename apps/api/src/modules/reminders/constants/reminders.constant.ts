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

/**
 * How often the plan job writes today's and tomorrow's reminders, in seconds.
 * @public
 */
export const RemindersPlanIntervalSeconds = 600;

/**
 * How often the send job delivers the due reminders, in seconds.
 * @public
 */
export const RemindersSendIntervalSeconds = 30;

/**
 * Users read per page by the plan job.
 * @public
 */
export const RemindersPlanPageSize = 500;

/**
 * Due rows one send transaction locks and delivers.
 * @public
 */
export const RemindersSendBatchSize = 100;

/**
 * The longest lead time: the banner looks this far back for a due reminder.
 * @public
 */
export const RemindersMaxLeadMinutes = 30;

/**
 * Where a reminder notification opens.
 * @public
 */
export const RemindersNotificationUrl = '/today';

/**
 * The prayer names a notification shows.
 * @public
 */
export const RemindersPrayerNames = {
    fajr: 'الفجر',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
} as const;
