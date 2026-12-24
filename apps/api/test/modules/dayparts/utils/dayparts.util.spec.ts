import type { IDayparts } from '@modules/dayparts/interfaces/dayparts.interface';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';

describe('DaypartsUtil', () => {
    const util = new DaypartsUtil();
    const work = { areaId: 'a1', minutes: 60 };
    const rest = { areaId: null, minutes: 30 };

    it('cuts the part passing the end and drops those after it', () => {
        expect(util.fit([work, rest], 200)).toEqual([work, rest]);
        expect(util.fit([work, rest, work], 70)).toEqual([
            work,
            { areaId: null, minutes: 10 },
        ]);
        expect(util.fit([work, rest], 60)).toEqual([work]);
    });

    it('gives the area of the part holding a minute, none in rest or in the open time', () => {
        const division = { startMinute: 400, parts: [work, rest] };

        expect(util.areaAt(division, 400)).toBe('a1');
        expect(util.areaAt(division, 459)).toBe('a1');
        expect(util.areaAt(division, 460)).toBeNull();
        expect(util.areaAt(division, 490)).toBeNull();
        expect(util.areaAt({ startMinute: 400, parts: [] }, 400)).toBeNull();
    });

    it('maps the start to HH:MM and leaves the suggestion out', () => {
        expect(
            util.mapDto({
                block: 'after_fajr',
                startMinute: 431,
                parts: [work],
                suggestedAreaId: 'a2',
            } as IDayparts),
        ).toEqual({ block: 'after_fajr', start: '07:11', parts: [work] });
    });
});
