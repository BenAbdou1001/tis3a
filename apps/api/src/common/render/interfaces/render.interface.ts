import type { ShareFormat } from '@tis3a/contracts';

/** What a day card shows; the caller drops a note that is too long. */
export interface IRenderCard {
    format: ShareFormat;
    /** `YYYY-MM-DD`. */
    date: string;
    /** The day's sessions, in minutes since local midnight. */
    /** Minutes since local midnight of the day's five prayers, ticked on the ring. */
    prayers: number[];
    sessions: { startMinute: number; minutes: number }[];
    minutes: number;
    sessionCount: number;
    /** `consistency` is a ratio from 0 to 1. */
    streak: { habitName: string; days: number; consistency: number } | null;
    note: string | null;
}
