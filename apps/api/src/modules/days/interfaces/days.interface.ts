import type {
    IPrayerBlock,
    IPrayerTimes,
} from '@common/prayer/interfaces/prayer.interface';

/** A user's day as the domain hands it to other modules: minutes since local midnight, not text. */
export interface IDay {
    /** The local calendar date `YYYY-MM-DD`. */
    date: string;
    timezone: string;
    times: IPrayerTimes;
    blocks: IPrayerBlock[];
}
