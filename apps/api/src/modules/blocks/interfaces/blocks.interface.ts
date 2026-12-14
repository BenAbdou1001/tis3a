import type { InferSelectModel } from 'drizzle-orm';
import type { blockSettingsTable } from '@modules/blocks/tables/blocks.block-settings.table';

export type IBlockSetting = InferSelectModel<typeof blockSettingsTable>;

/** One block and its type, as stored (without owner or timestamp). */
export type IBlockSettingValue = Pick<IBlockSetting, 'block' | 'type'>;
