import { DaysUtil } from '@modules/days/utils/days.util';

describe('DaysUtil', () => {
    const util = new DaysUtil();

    it('counts both ends of a range', () => {
        expect(util.countDays('2026-03-01', '2026-03-01')).toBe(1);
        expect(util.countDays('2026-01-01', '2026-02-11')).toBe(42);
        expect(util.countDays('2026-01-01', '2026-02-12')).toBe(43);
    });

    it('lists every date across a month, a year and a leap day', () => {
        expect(util.datesBetween('2026-12-30', '2027-01-02')).toEqual([
            '2026-12-30',
            '2026-12-31',
            '2027-01-01',
            '2027-01-02',
        ]);
        expect(util.datesBetween('2028-02-28', '2028-03-01')).toEqual([
            '2028-02-28',
            '2028-02-29',
            '2028-03-01',
        ]);
    });

    it('maps minutes to HH:MM, ending the last block at 24:00', () => {
        const dto = util.mapDto({
            date: '2026-06-21',
            timezone: 'Africa/Algiers',
            times: {
                instants: {
                    fajr: new Date('2026-06-21T02:59:00Z'),
                    dhuhr: new Date('2026-06-21T11:50:00Z'),
                    asr: new Date('2026-06-21T15:41:00Z'),
                    maghrib: new Date('2026-06-21T19:10:00Z'),
                    isha: new Date('2026-06-21T20:40:00Z'),
                },
                minutes: {
                    fajr: 239,
                    dhuhr: 770,
                    asr: 1001,
                    maghrib: 1210,
                    isha: 1300,
                },
                adjusted: false,
            },
            blocks: [
                {
                    name: 'after_isha',
                    startMinute: 1330,
                    endMinute: 1440,
                    durationMinutes: 110,
                    type: 'rest',
                    exists: true,
                },
            ],
        });

        expect(dto.prayers[0]).toEqual({
            name: 'fajr',
            time: '03:59',
            at: '2026-06-21T02:59:00.000Z',
        });
        expect(dto.blocks[0]).toMatchObject({ start: '22:10', end: '24:00' });
        expect(dto.adjusted).toBe(false);
    });
});
