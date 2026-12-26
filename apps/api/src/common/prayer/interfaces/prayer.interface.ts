import type {
    Block,
    BlockType,
    CalcMethod,
    HighLatRule,
    Madhab,
    Prayer,
} from '@tis3a/contracts';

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
    /** Minutes added to each computed time (the user's mosque); none without it. */
    offsets?: IPrayerMap<number>;
}

export interface IPrayerTimes {
    /** UTC instants, rounded to the minute. */
    instants: IPrayerMap<Date>;
    /** Minutes since local midnight (0…1439), strictly ascending in prayer order. */
    minutes: IPrayerMap<number>;
    /** The user's high-latitude rule gave no usable day, so `seventh_of_the_night` was used instead. */
    adjusted: boolean;
}

export interface IPrayerBlock {
    name: Block;
    /** Minutes since local midnight (0…1440). */
    startMinute: number;
    endMinute: number;
    durationMinutes: number;
    type: BlockType;
    /** `false` for a block dropped that day (a before-block under 30 minutes, or no room before midnight). */
    exists: boolean;
}

export interface IPrayerNext {
    prayer: Prayer;
    /** Minutes since local midnight. */
    minute: number;
}

export type IPrayerNow = {
    /** `null` after Isha: tomorrow's Fajr is another day's times. */
    nextPrayer: IPrayerNext | null;
    minutesToNextPrayer: number | null;
} & (
    | { kind: 'block'; block: IPrayerBlock }
    | { kind: 'prayer'; prayer: Prayer; nextBlock: IPrayerBlock | null }
    | { kind: 'night' }
);

/**
 * How a user's weeks are aligned (A1.8 FR-04): on `weekStartDow` (0 = Monday … 6 = Sunday) until `weekStartNextFrom`,
 * on `weekStartDowNext` from it. The settings row has this shape, so it is passed as is.
 */
export interface IPrayerWeekCalendar {
    weekStartDow: number;
    weekStartDowNext: number | null;
    weekStartNextFrom: string | null;
}

/** One user-week: 7 days, or fewer for the short week before a week-start change applies. */
export interface IPrayerWeek {
    start: string;
    end: string;
}
