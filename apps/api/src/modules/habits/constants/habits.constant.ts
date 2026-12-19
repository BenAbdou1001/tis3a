/**
 * Longest habit name accepted (data model: 1–40).
 * @public
 */
export const HabitsNameMaxLength = 40;

/**
 * Days GET /v1/habits/history/:id returns, ending today.
 * @public
 */
export const HabitsHistoryDays = 365;

/**
 * Late check-offs within the last `HabitsSlippingDays` days that make a habit slipping.
 * @public
 */
export const HabitsSlippingLateChecks = 3;

/**
 * Window, in days ending today, that slipping looks at.
 * @public
 */
export const HabitsSlippingDays = 7;
