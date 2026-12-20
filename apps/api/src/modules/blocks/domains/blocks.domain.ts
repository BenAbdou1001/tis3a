import type { IDatabaseTableRows } from '@common/database/interfaces/database.interface';
import { Injectable } from '@nestjs/common';
import { BLOCKS } from '@tis3a/contracts';
import { BlocksInvalidLayoutException } from '@modules/blocks/exceptions/blocks.invalid-layout.exception';
import type { IBlockSettingValue } from '@modules/blocks/interfaces/blocks.interface';
import { BlocksRepository } from '@modules/blocks/repositories/blocks.repository';
import { BlocksUtil } from '@modules/blocks/utils/blocks.util';

@Injectable()
export class BlocksDomain {
    constructor(
        private readonly blocksRepository: BlocksRepository,
        private readonly blocksUtil: BlocksUtil,
    ) {}

    /** The ten rows of the user; the defaults are created on the first read. */
    async getSettings(userId: string): Promise<IBlockSettingValue[]> {
        const existing = await this.blocksRepository.findByUserId(userId);
        if (existing.length === BLOCKS.length) {
            return existing;
        }
        await this.blocksRepository.insertMissing(
            userId,
            this.blocksUtil.defaults(),
        );

        return this.blocksRepository.findByUserId(userId);
    }

    /** Replaces the layout. It applies from today: no history of past layouts is kept. */
    async saveSettings(
        userId: string,
        blocks: IBlockSettingValue[],
    ): Promise<IBlockSettingValue[]> {
        const names = new Set(blocks.map(({ block }) => block));
        if (blocks.length !== BLOCKS.length || names.size !== BLOCKS.length) {
            throw new BlocksInvalidLayoutException();
        }
        await this.blocksRepository.upsertMany(userId, blocks);

        return this.blocksRepository.findByUserId(userId);
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.blocksRepository.findAllForExport(userId);
    }
}
