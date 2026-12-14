import type {
    IBlockSetting,
    IBlockSettingValue,
} from '@modules/blocks/interfaces/blocks.interface';

export interface IBlocksRepository {
    findByUserId(userId: string): Promise<IBlockSetting[]>;
    /** Inserts the rows the user does not have yet; never changes an existing row. */
    insertMissing(userId: string, rows: IBlockSettingValue[]): Promise<void>;
    /** Inserts or updates every given row in one statement. */
    upsertMany(userId: string, rows: IBlockSettingValue[]): Promise<void>;
}
