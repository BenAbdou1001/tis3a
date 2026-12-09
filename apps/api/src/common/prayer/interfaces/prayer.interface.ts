import type { CalcMethod, HighLatRule, Madhab, Prayer } from '@tis3a/contracts';

export type IPrayerMap<T> = Record<Prayer, T>;

export interface IPrayerTimesInput {
    /** `null` or `undefined` (no location saved yet) raises `PrayerLocationMissingException`. */
    lat: number | null | undefined;
    lng: number | null | undefined;
    /** The local calendar date `YYYY-MM-DD` in `timezone`. */
    date: string;
    /** IANA zone of the location. */
    timezone: string;
    method: CalcMethod;
    madhab: Madhab;
    highLatRule: HighLatRule;
}

export interface IPrayerTimes {
    /** UTC instants, rounded to the minute. */
    instants: IPrayerMap<Date>;
    /** Minutes since local midnight (0…1439), strictly ascending in prayer order. */
    minutes: IPrayerMap<number>;
    /** The user's high-latitude rule gave no usable day, so `seventh_of_the_night` was used instead. */
    adjusted: boolean;
}
