/**
 * How long Today stays cached per user (FR-03); any write of the user clears it sooner.
 * @public
 */
export const TodayCacheSeconds = 30;

/**
 * The cache key of Today.
 * @public
 */
export const TodayCacheKey = 'today';
