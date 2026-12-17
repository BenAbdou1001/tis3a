import { SWATCHES } from '@tis3a/contracts';
import type { Swatch } from '@tis3a/contracts';
import type {
    IAreas,
    ISubCategory,
} from '@modules/areas/interfaces/areas.interface';
import { AreasUtil } from '@modules/areas/utils/areas.util';

describe('AreasUtil', () => {
    const util = new AreasUtil();

    describe('nextSwatch', () => {
        it('gives 9 areas 8 distinct swatches, then reuses the first', () => {
            const used: Swatch[] = [];
            for (let index = 0; index < 9; index += 1) {
                used.push(util.nextSwatch(used));
            }

            expect(used.slice(0, 8)).toEqual([...SWATCHES]);
            expect(used[8]).toBe('violet');
        });

        it('takes the first unused swatch, even after a gap', () => {
            expect(util.nextSwatch(['violet', 'ochre'])).toBe('slate');
        });
    });

    describe('moveTo', () => {
        it('moves an id to the given index and clamps past the end', () => {
            expect(util.moveTo(['a', 'b', 'c'], 'c', 0)).toEqual([
                'c',
                'a',
                'b',
            ]);
            expect(util.moveTo(['a', 'b', 'c'], 'a', 99)).toEqual([
                'b',
                'c',
                'a',
            ]);
        });
    });

    it('groups sub-categories under their area and maps the DTO', () => {
        const area = {
            id: 'a',
            userId: 'u',
            name: 'Work',
            swatch: 'teal',
            position: 0,
            archivedAt: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        } as IAreas;
        const sub = { id: 's', areaId: 'a', name: 'Email' } as ISubCategory;
        const other = { id: 't', areaId: 'b', name: 'Other' } as ISubCategory;

        const [grouped] = util.withSubCategories([area], [sub, other]);

        expect(util.mapDto(grouped!)).toEqual({
            id: 'a',
            name: 'Work',
            swatch: 'teal',
            position: 0,
            subCategories: [{ id: 's', name: 'Email' }],
        });
    });
});
