import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';
import type { subCategoriesTable } from '@modules/areas/tables/areas.sub-categories.table';
import type { areasTable } from '@modules/areas/tables/areas.table';

export type IAreas = InferSelectModel<typeof areasTable>;
export type ISubCategory = InferSelectModel<typeof subCategoriesTable>;

/** The columns a create sets (the owner is passed apart). */
export type IAreasCreate = Pick<
    InferInsertModel<typeof areasTable>,
    'name' | 'swatch' | 'position'
>;
export type IAreasChange = Partial<Pick<IAreas, 'name' | 'swatch'>>;

/** One item of a sub-category list: without `id` it is new. */
export interface ISubCategoryInput {
    id?: string;
    name: string;
}

export type IAreasWithSubCategories = IAreas & {
    subCategories: ISubCategory[];
};
