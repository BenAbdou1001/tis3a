import { PRAYERS } from '@tis3a/contracts';
import type { Block, BlockType } from '@tis3a/contracts';
import type {
    IPrayerBlock,
    IPrayerMap,
    IPrayerNext,
    IPrayerNow,
} from '@common/prayer/interfaces/prayer.interface';

export const PrayerGapMinutes = 30;
export const PrayerWarningMinutes = 15;
const DayMinutes = 1440;

/** Before-block length of a prayer window (decision D-08): 40 % of it, at most 60, none under 30. */
export function beforeBlockMinutes(window: number): number {
    const before = Math.min(60, Math.round(0.4 * window));
    return before < PrayerGapMinutes ? 0 : before;
}

/** The ten blocks of a day in `BLOCKS` order; a dropped block keeps its place with zero length and `exists: false`. */
export function blocksForDay(
    times: IPrayerMap<number>,
    blockTypes: Record<Block, BlockType>,
): IPrayerBlock[] {
    const spans: [Block, number, number][] = [['before_fajr', 0, times.fajr]];
    PRAYERS.slice(0, -1).forEach((prayer, i) => {
        const next = times[PRAYERS[i + 1]];
        // Prayers closer than the gap leave no window: min() keeps it at zero instead of negative.
        const start = Math.min(times[prayer] + PrayerGapMinutes, next);
        const split = next - beforeBlockMinutes(next - start);
        spans.push(
            [`after_${prayer}`, start, split],
            [`before_${PRAYERS[i + 1]}`, split, next],
        );
    });
    spans.push([
        'after_isha',
        Math.min(times.isha + PrayerGapMinutes, DayMinutes),
        DayMinutes,
    ]);
    return spans.map(([name, startMinute, endMinute]) => ({
        name,
        startMinute,
        endMinute,
        durationMinutes: endMinute - startMinute,
        type: blockTypes[name],
        exists: endMinute > startMinute,
    }));
}

/** Where a local minute (0…1439) falls: a block, a prayer gap, or the night; plus the next prayer of the same day. */
export function whereIsNow(
    blocks: IPrayerBlock[],
    times: IPrayerMap<number>,
    minute: number,
): IPrayerNow {
    const upcoming = PRAYERS.find(prayer => times[prayer] > minute);
    const nextPrayer = upcoming
        ? { prayer: upcoming, minute: times[upcoming] }
        : null;
    const base = {
        nextPrayer,
        minutesToNextPrayer: nextPrayer ? nextPrayer.minute - minute : null,
    };

    const block = blocks.find(
        b => b.exists && b.startMinute <= minute && minute < b.endMinute,
    );
    if (block) {
        return { ...base, kind: 'block', block };
    }
    const prayer = PRAYERS.filter(p => times[p] <= minute).at(-1);
    if (prayer && minute < times[prayer] + PrayerGapMinutes) {
        const nextBlock = blocks.find(b => b.exists && b.startMinute > minute);
        return {
            ...base,
            kind: 'prayer',
            prayer,
            nextBlock: nextBlock ?? null,
        };
    }
    return { ...base, kind: 'night' };
}

/** True from 15 minutes before the next prayer until it starts. */
export function prayerWarning(
    minute: number,
    nextPrayer: IPrayerNext | null,
): boolean {
    if (!nextPrayer) {
        return false;
    }
    const left = nextPrayer.minute - minute;
    return left > 0 && left <= PrayerWarningMinutes;
}

/** True when a planned end passes the next prayer; ending exactly at it does not. */
export function endsAfterPrayer(
    endMinute: number,
    nextPrayer: IPrayerNext | null,
): boolean {
    return nextPrayer !== null && endMinute > nextPrayer.minute;
}
