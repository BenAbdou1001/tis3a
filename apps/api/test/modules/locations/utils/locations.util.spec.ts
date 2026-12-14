import { LocationsUtil } from '@modules/locations/utils/locations.util';

describe('LocationsUtil', () => {
    const util = new LocationsUtil();

    it('normalises a search key', () => {
        expect(util.searchKey('  New   YORK ')).toBe('new york');
    });

    it('rounds coordinates to 3 decimals and never keys -0', () => {
        expect(util.reverseKey(36.75384, 3.05876)).toBe('36.754,3.059');
        expect(util.reverseKey(-0.0001, 0)).toBe('0,0');
    });

    it('reads the primary language of Accept-Language', () => {
        expect(util.localeOf('fr-CH, fr;q=0.9, en;q=0.8')).toBe('fr');
        expect(util.localeOf('AR')).toBe('ar');
        expect(util.localeOf(undefined)).toBe('ar');
        expect(util.localeOf('*')).toBe('ar');
        expect(util.localeOf('de-DE')).toBe('ar');
    });

    it('treats an entry as fresh for 30 days', () => {
        const now = new Date('2026-07-01T00:00:00Z');
        expect(util.isFresh(new Date('2026-06-02T00:00:01Z'), now)).toBe(true);
        expect(util.isFresh(new Date('2026-06-01T00:00:00Z'), now)).toBe(false);
    });

    it('formats times as HH:MM', () => {
        expect(util.formatMinutes(239)).toBe('03:59');
        expect(
            util.formatTimes({
                fajr: 0,
                dhuhr: 770,
                asr: 1000,
                maghrib: 1210,
                isha: 1300,
            }),
        ).toEqual({
            fajr: '00:00',
            dhuhr: '12:50',
            asr: '16:40',
            maghrib: '20:10',
            isha: '21:40',
        });
    });

    it('labels every method', () => {
        expect(util.methodLabel('mwl')).toBe('Muslim World League');
    });
});
