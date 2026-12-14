import { BLOCKS } from '@tis3a/contracts';
import { BlocksUtil } from '@modules/blocks/utils/blocks.util';

describe('BlocksUtil', () => {
    const util = new BlocksUtil();

    it('defaults to Rest on before_fajr, before_asr, before_maghrib and after_isha, Focus elsewhere', () => {
        const defaults = util.defaults();

        expect(defaults.map(row => row.block)).toEqual([...BLOCKS]);
        expect(
            defaults.filter(row => row.type === 'rest').map(row => row.block),
        ).toEqual([
            'before_fajr',
            'before_asr',
            'before_maghrib',
            'after_isha',
        ]);
    });

    it('maps rows to day order and drops every other column', () => {
        const rows = [
            { block: 'after_isha', type: 'focus', userId: 'u' },
            { block: 'before_fajr', type: 'rest', userId: 'u' },
        ] as const;

        expect(util.mapDtos([...rows])).toEqual([
            { block: 'before_fajr', type: 'rest' },
            { block: 'after_isha', type: 'focus' },
        ]);
    });
});
