import { ClosesUtil } from '@modules/closes/utils/closes.util';
import type { IHabitsItem } from '@modules/habits/interfaces/habits.interface';

describe('ClosesUtil', () => {
    const util = new ClosesUtil();
    const filled = (cells: (string | null)[]) =>
        cells.flatMap((areaId, index) => (areaId ? [[index, areaId]] : []));

    it('fills three cells for a 90-minute session', () => {
        const cells = util.cells([
            { areaId: 'a', startMinute: 600, minutes: 90 },
        ]);

        expect(cells).toHaveLength(48);
        expect(filled(cells)).toEqual([
            [20, 'a'],
            [21, 'a'],
            [22, 'a'],
        ]);
    });

    it('rounds to the nearest cell, fills at least one, keeps the first area and stops at midnight', () => {
        const cells = util.cells([
            { areaId: 'a', startMinute: 615, minutes: 10 },
            { areaId: 'b', startMinute: 620, minutes: 60 },
            { areaId: 'c', startMinute: 1410, minutes: 90 },
        ]);

        expect(filled(cells)).toEqual([
            [21, 'a'],
            [22, 'b'],
            [47, 'c'],
        ]);
        expect(
            filled(
                util.cells([{ areaId: 'd', startMinute: 1425, minutes: 15 }]),
            ),
        ).toEqual([[47, 'd']]);
    });

    it('names the habit with the longest current streak, or none', () => {
        const habit = (id: string, current: number) =>
            ({ id, name: id, streak: { current } }) as IHabitsItem;

        expect(
            util.longestStreak([habit('Quran', 3), habit('Walk', 5)]),
        ).toEqual({ habitId: 'Walk', habitName: 'Walk', days: 5 });
        expect(util.longestStreak([habit('Quran', 0)])).toBeNull();
    });

    it('maps a close to the wire', () => {
        expect(
            util.mapDto({
                id: 'c1',
                userId: 'u1',
                localDate: '2026-12-19',
                mode: 'quiet',
                note: null,
                closedAt: new Date('2026-12-19T20:00:00.000Z'),
                locksAt: new Date('2026-12-20T05:20:00.000Z'),
                undoneAt: null,
            }),
        ).toEqual({
            id: 'c1',
            date: '2026-12-19',
            mode: 'quiet',
            note: null,
            closedAt: '2026-12-19T20:00:00.000Z',
            locksAt: '2026-12-20T05:20:00.000Z',
        });
    });
});
