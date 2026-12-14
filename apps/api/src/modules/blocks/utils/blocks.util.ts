import { Injectable } from '@nestjs/common';
import { BLOCKS } from '@tis3a/contracts';
import type { BlockSettingDto, BlockType } from '@tis3a/contracts';
import type { IBlockSettingValue } from '@modules/blocks/interfaces/blocks.interface';

/** PRD FR-10: these four default to Rest, every other block to Focus. */
const DEFAULT_REST = new Set([
    'before_fajr',
    'before_asr',
    'before_maghrib',
    'after_isha',
]);

@Injectable()
export class BlocksUtil {
    /** The ten default rows, in day order. */
    defaults(): IBlockSettingValue[] {
        return BLOCKS.map(block => ({
            block,
            type: (DEFAULT_REST.has(block) ? 'rest' : 'focus') as BlockType,
        }));
    }

    /** Keeps only `block` and `type`, sorted in day order. */
    mapDtos(rows: IBlockSettingValue[]): BlockSettingDto[] {
        return BLOCKS.flatMap(block => {
            const row = rows.find(candidate => candidate.block === block);

            return row ? [{ block, type: row.type }] : [];
        });
    }
}
