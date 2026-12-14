import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
    isTimezone,
    localDate,
    localMinute,
} from '@common/clock/utils/clock.util';

const src = join(import.meta.dirname, '../../../../src');
const ruleFile = /\/(domains|utils)\/[^/]+\.ts$/;
// Wall-clock reads: `new Date()` and `Date.now()`; `new Date(value)` only wraps a given value.
const direct = /new Date\(\s*\)|Date\.now\(/;

describe('clock util', () => {
    it('handles the Europe/London DST change (clocks go forward 01:00 → 02:00)', () => {
        const before = new Date('2026-03-29T00:59:00Z');
        const after = new Date('2026-03-29T01:00:00Z');
        expect(localDate(before, 'Europe/London')).toBe('2026-03-29');
        expect(localMinute(before, 'Europe/London')).toBe(59);
        expect(localMinute(after, 'Europe/London')).toBe(120);
        expect(
            localDate(new Date('2026-10-24T23:30:00Z'), 'Europe/London'),
        ).toBe('2026-10-25');
    });

    it('is already on the next day in Pacific/Kiritimati (UTC+14)', () => {
        const instant = new Date('2026-06-15T10:30:00Z');
        expect(localDate(instant, 'UTC')).toBe('2026-06-15');
        expect(localDate(instant, 'Pacific/Kiritimati')).toBe('2026-06-16');
        expect(localMinute(instant, 'Pacific/Kiritimati')).toBe(30);
    });

    it('returns 0 at local midnight, never 1440', () => {
        expect(localMinute(new Date('2026-01-01T00:00:00Z'), 'UTC')).toBe(0);
        expect(localMinute(new Date('2026-01-01T23:59:00Z'), 'UTC')).toBe(1439);
    });

    it('throws RangeError on an unknown zone', () => {
        expect(() => localDate(new Date(), 'Mars/Base')).toThrow(RangeError);
    });

    it('no domain or util reads the system clock directly', () => {
        const offenders = readdirSync(src, {
            recursive: true,
            encoding: 'utf8',
        })
            .map(f => `/${f}`)
            .filter(f => ruleFile.test(f))
            .filter(f => direct.test(readFileSync(join(src, f), 'utf8')));
        expect(offenders).toEqual([]);
    });

    it('isTimezone tells IANA zones from anything else', () => {
        expect(isTimezone('Africa/Algiers')).toBe(true);
        expect(isTimezone('UTC')).toBe(true);
        expect(isTimezone('Mars/Base')).toBe(false);
        expect(isTimezone('')).toBe(false);
    });
});
