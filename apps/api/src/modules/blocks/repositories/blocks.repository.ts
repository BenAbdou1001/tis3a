import type { IDatabaseTableRows } from '@common/database/interfaces/database.interface';
import { Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IBlockSetting,
    IBlockSettingValue,
} from '@modules/blocks/interfaces/blocks.interface';
import type { IBlocksRepository } from '@modules/blocks/interfaces/blocks.repository.interface';
import { blockSettingsTable } from '@modules/blocks/tables/blocks.block-settings.table';

@Injectable()
export class BlocksRepository implements IBlocksRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findByUserId(userId: string): Promise<IBlockSetting[]> {
        return this.databaseService.client
            .select()
            .from(blockSettingsTable)
            .where(eq(blockSettingsTable.userId, userId));
    }

    async insertMissing(
        userId: string,
        rows: IBlockSettingValue[],
    ): Promise<void> {
        await this.databaseService.client
            .insert(blockSettingsTable)
            .values(rows.map(row => ({ ...row, userId })))
            .onConflictDoNothing();
    }

    async upsertMany(
        userId: string,
        rows: IBlockSettingValue[],
    ): Promise<void> {
        await this.databaseService.client
            .insert(blockSettingsTable)
            .values(rows.map(row => ({ ...row, userId })))
            .onConflictDoUpdate({
                target: [blockSettingsTable.userId, blockSettingsTable.block],
                set: {
                    type: sql`excluded.type`,
                    updatedAt: sql`now()`,
                },
            });
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            block_settings: await db
                .select()
                .from(blockSettingsTable)
                .where(eq(blockSettingsTable.userId, userId)),
        };
    }
}
