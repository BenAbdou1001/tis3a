/**
 * Most days back a session can be logged (D-11), on top of "the current week only".
 * @public
 */
export const SessionsLogMaxDaysBack = 7;

/**
 * Most days one list covers (both ends included).
 * @public
 */
export const SessionsListMaxDays = 42;

/**
 * How long a deleted session can be restored before the purge job removes it.
 * @public
 */
export const SessionsRestoreWindowMs = 86_400_000;

/**
 * How often the purge job runs.
 * @public
 */
export const SessionsPurgeIntervalSeconds = 3600;

/**
 * How long a timer discarded under 300 s can be restored.
 * @public
 */
export const SessionsTimerRestoreWindowMs = 5000;

/**
 * How long a reminder's pause or stop token works (A2.9).
 * @public
 */
export const SessionsActionTokenTtlSeconds = 300;
