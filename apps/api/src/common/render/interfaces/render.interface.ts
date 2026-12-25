import type { ShareFormat, Swatch } from '@tis3a/contracts';

/** What a day card shows; the caller drops a note that is too long. */
export interface IRenderCard {
    format: ShareFormat;
    /** `YYYY-MM-DD`. */
    date: string;
    /** Minutes since local midnight of the day's five prayers, Fajr to Isha: points on the sky. */
    prayers: number[];
    /** The day's sessions, in minutes since local midnight, in the colour of their area. */
    sessions: { startMinute: number; minutes: number; swatch: Swatch }[];
    minutes: number;
    sessionCount: number;
    /** `consistency` is a ratio from 0 to 1. */
    streak: { habitName: string; days: number; consistency: number } | null;
    note: string | null;
}
