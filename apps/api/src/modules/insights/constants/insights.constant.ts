/**
 * Longest insights range, in days (both ends included).
 * @public
 */
export const InsightsRangeMaxDays = 366;

/**
 * Longest range whose bars are per day; longer ranges get one bar per week.
 * @public
 */
export const InsightsDailyBarsMaxDays = 31;

/**
 * Longest range whose area bars are per day.
 * @public
 */
export const InsightsAreaDayBarsMaxDays = 14;

/**
 * Longest range whose area bars are per week (14 weeks, so three months stay weekly); longer ranges get months.
 * @public
 */
export const InsightsAreaWeekBarsMaxDays = 98;
