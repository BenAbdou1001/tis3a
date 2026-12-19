/**
 * Status codes raised by the `plans` module.
 * @public
 */
export enum EnumPlansStatusCodeError {
    notFound = 51800,
    alreadyExists = 51801,
    pointsNotNine = 51802,
    goalTooShort = 51803,
    weekOver = 51804,
    weekInvalid = 51805,
    rebalanceUnchanged = 51806,
}
