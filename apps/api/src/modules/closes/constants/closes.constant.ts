/**
 * Tries of a share image before it is `failed`, and the delay before each (from its creation, in seconds).
 * @public
 */
export const ClosesShareBackoffSeconds = [0, 2, 10] as const;

/**
 * How long POST /v1/closes/share/:id waits for the render.
 * @public
 */
export const ClosesShareWaitMs = 2000;

/**
 * A pending row past its last try for this long lost its run (a crash): the queue fails it.
 * @public
 */
export const ClosesShareStuckSeconds = 60;

/**
 * Share images are deleted this long after their creation (D-09).
 * @public
 */
export const ClosesShareKeepHours = 24;

/**
 * An image of a week is taken again only this long after its creation: the week still fills up.
 * @public
 */
export const ClosesShareWeekReuseSeconds = 60;

/**
 * Seconds between two runs of the render queue.
 * @public
 */
export const ClosesShareRenderIntervalSeconds = 5;

/**
 * Seconds between two purges of old share images.
 * @public
 */
export const ClosesSharePurgeIntervalSeconds = 3600;

/**
 * Pending images one queue run takes.
 * @public
 */
export const ClosesShareBatch = 10;
