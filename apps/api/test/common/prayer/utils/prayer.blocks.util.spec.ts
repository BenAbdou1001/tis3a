import { BLOCKS, PRAYERS } from '@tis3a/contracts';
import type { Block, BlockType } from '@tis3a/contracts';
import type { IPrayerMap } from '@common/prayer/interfaces/prayer.interface';
import {
    PrayerGapMinutes,
    beforeBlockMinutes,
    blocksForDay,
    endsAfterPrayer,
    prayerWarning,
    whereIsNow,
} from '@common/prayer/utils/prayer.blocks.util';

const hm = (value: string): number => {
    const [h, m] = value.split(':').map(Number);
    return h * 60 + m;
};
const at = (values: string[]): IPrayerMap<number> => ({
    fajr: hm(values[0]),
    dhuhr: hm(values[1]),
    asr: hm(values[2]),
    maghrib: hm(values[3]),
    isha: hm(values[4]),
});

const REST: Block[] = [
    'before_fajr',
    'before_asr',
    'before_maghrib',
    'after_isha',
];
const types = Object.fromEntries(
    BLOCKS.map(b => [b, REST.includes(b) ? 'rest' : 'focus']),
) as Record<Block, BlockType>;

// Algiers, ISNA, 2026-06-21 (the A0.4 fixture); splits worked out by hand in the table below.
const ALGIERS_SUMMER = at(['03:59', '12:50', '16:41', '20:10', '21:40']);
const OSLO_SUMMER = at(['03:10', '13:19', '18:00', '22:44', '23:28']);

describe('beforeBlockMinutes', () => {
    it.each([
        // window minutes, expected before-block minutes (0 = no before block)
        [501, 60],
        [201, 60],
        [179, 60],
        [97, 39],
        [74, 30],
        [72, 0],
        [60, 0],
        [45, 0],
        [0, 0],
        [-5, 0],
    ])('a %i-minute window gives a %i-minute before block', (window, want) => {
        expect(beforeBlockMinutes(window)).toBe(want);
    });
});

describe('blocksForDay', () => {
    it('splits the Algiers summer day as the rule computes by hand', () => {
        const blocks = blocksForDay(ALGIERS_SUMMER, types);
        expect(
            blocks.map(b => [b.name, b.startMinute, b.endMinute, b.exists]),
        ).toEqual([
            ['before_fajr', 0, 239, true],
            ['after_fajr', 269, 710, true],
            ['before_dhuhr', 710, 770, true],
            ['after_dhuhr', 800, 941, true],
            ['before_asr', 941, 1001, true],
            ['after_asr', 1031, 1150, true],
            ['before_maghrib', 1150, 1210, true],
            // Maghrib to Isha: window 60, 40 % = 24 < 30, so after_maghrib takes it all.
            ['after_maghrib', 1240, 1300, true],
            ['before_isha', 1300, 1300, false],
            ['after_isha', 1330, 1440, true],
        ]);
    });

    it('returns the ten blocks in order with durations and the configured types', () => {
        const blocks = blocksForDay(ALGIERS_SUMMER, types);
        expect(blocks.map(b => b.name)).toEqual([...BLOCKS]);
        for (const b of blocks) {
            expect(b.durationMinutes).toBe(b.endMinute - b.startMinute);
            expect(b.type).toBe(types[b.name]);
        }
    });

    it('keeps the whole 45-minute window in the after-block', () => {
        // Window 45 minutes (Dhuhr gap ends 13:20, Asr at 14:05): 40 % = 18, no before_asr.
        const times = at(['04:00', '12:50', '14:05', '20:00', '21:30']);
        const blocks = blocksForDay(times, types);
        const afterDhuhr = blocks.find(b => b.name === 'after_dhuhr');
        const beforeAsr = blocks.find(b => b.name === 'before_asr');
        expect(beforeAsr).toMatchObject({ exists: false, durationMinutes: 0 });
        expect(afterDhuhr).toMatchObject({
            startMinute: hm('13:20'),
            endMinute: hm('14:05'),
            durationMinutes: 45,
        });
    });

    it('keeps a short Isha tail and drops it when Isha is too close to midnight', () => {
        const oslo = blocksForDay(OSLO_SUMMER, types).at(-1);
        expect(oslo).toMatchObject({ startMinute: 1438, durationMinutes: 2 });

        const late = blocksForDay({ ...OSLO_SUMMER, isha: 1420 }, types).at(-1);
        expect(late).toMatchObject({ exists: false, durationMinutes: 0 });
    });

    it('never gives a negative window when prayers are closer than the gap', () => {
        const blocks = blocksForDay(
            { fajr: 300, dhuhr: 700, asr: 900, maghrib: 1100, isha: 1110 },
            types,
        );
        for (const b of blocks) {
            expect(b.durationMinutes).toBeGreaterThanOrEqual(0);
        }
        expect(blocks.find(b => b.name === 'after_maghrib')?.exists).toBe(
            false,
        );
    });
});

describe('whereIsNow', () => {
    const blocks = blocksForDay(ALGIERS_SUMMER, types);

    it('finds the block, the next prayer and the minutes to it', () => {
        const now = whereIsNow(blocks, ALGIERS_SUMMER, 100);
        expect(now).toMatchObject({
            kind: 'block',
            block: { name: 'before_fajr' },
            nextPrayer: { prayer: 'fajr', minute: 239 },
            minutesToNextPrayer: 139,
        });
    });

    it('reports the prayer gap with the block that follows it', () => {
        expect(whereIsNow(blocks, ALGIERS_SUMMER, 239)).toMatchObject({
            kind: 'prayer',
            prayer: 'fajr',
            nextBlock: { name: 'after_fajr' },
            nextPrayer: { prayer: 'dhuhr' },
            minutesToNextPrayer: 531,
        });
        expect(whereIsNow(blocks, ALGIERS_SUMMER, 268)).toMatchObject({
            kind: 'prayer',
            prayer: 'fajr',
        });
        expect(whereIsNow(blocks, ALGIERS_SUMMER, 269)).toMatchObject({
            kind: 'block',
            block: { name: 'after_fajr' },
        });
    });

    it('has no next prayer after Isha', () => {
        expect(whereIsNow(blocks, ALGIERS_SUMMER, 1300)).toMatchObject({
            kind: 'prayer',
            prayer: 'isha',
            nextBlock: { name: 'after_isha' },
            nextPrayer: null,
            minutesToNextPrayer: null,
        });
        expect(whereIsNow(blocks, ALGIERS_SUMMER, 1439)).toMatchObject({
            kind: 'block',
            block: { name: 'after_isha' },
            nextPrayer: null,
        });
    });

    it('skips a dropped block when naming the next block', () => {
        // Minute 1300 is the Isha gap; before_isha does not exist, so the next block is after_isha.
        const now = whereIsNow(blocks, ALGIERS_SUMMER, 1310);
        expect(now.kind === 'prayer' && now.nextBlock?.name).toBe('after_isha');
    });

    it('is the night once no block and no gap holds the minute', () => {
        expect(whereIsNow(blocks, ALGIERS_SUMMER, 1440).kind).toBe('night');
    });

    it.each([
        ['Algiers summer', ALGIERS_SUMMER],
        ['Oslo summer', OSLO_SUMMER],
        ['Isha at 23:50', { ...OSLO_SUMMER, isha: 1430 }],
    ])('answers every minute of the %s day exactly once', (_name, times) => {
        const day = blocksForDay(times, types);
        for (let minute = 0; minute < 1440; minute += 1) {
            const inBlocks = day.filter(
                b =>
                    b.exists && b.startMinute <= minute && minute < b.endMinute,
            ).length;
            const inGaps = PRAYERS.filter(
                p => times[p] <= minute && minute < times[p] + PrayerGapMinutes,
            ).length;
            expect(inBlocks + inGaps).toBe(1);
            expect(whereIsNow(day, times, minute).kind).not.toBe('night');
        }
    });
});

describe('prayerWarning', () => {
    const next = { prayer: 'dhuhr', minute: 770 } as const;

    it.each([
        [754, false],
        [755, true],
        [769, true],
        [770, false],
        [800, false],
    ])('at minute %i the warning is %s', (minute, want) => {
        expect(prayerWarning(minute, next)).toBe(want);
    });

    it('is off without a next prayer', () => {
        expect(prayerWarning(1400, null)).toBe(false);
    });
});

describe('endsAfterPrayer', () => {
    const next = { prayer: 'dhuhr', minute: 770 } as const;

    it.each([
        [769, false],
        [770, false],
        [771, true],
    ])('an end at minute %i gives %s', (end, want) => {
        expect(endsAfterPrayer(end, next)).toBe(want);
    });

    it('is false without a next prayer', () => {
        expect(endsAfterPrayer(1439, null)).toBe(false);
    });
});
