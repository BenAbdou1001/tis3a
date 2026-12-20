import type { IDatabaseTableRows } from '@common/database/interfaces/database.interface';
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
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
