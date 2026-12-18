/**
 * Status codes raised by the `sessions` module.
 * @public
 */
export enum EnumSessionsStatusCodeError {
    notFound = 51900,
    overlap = 51901,
    inFuture = 51902,
    outOfWindow = 51903,
    timerRunning = 51904,
    noTimer = 51905,
    actionTokenInvalid = 51906,
}
