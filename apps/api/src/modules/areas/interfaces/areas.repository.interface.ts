import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import type {
    IAreas,
    IAreasChange,
    IAreasCreate,
    ISubCategory,
    ISubCategoryInput,
} from '@modules/areas/interfaces/areas.interface';

export interface IAreasRepository {
    /** Active (not archived) areas, by position. */
    findActive(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAreas[]>;
    /** Sub-categories of the given areas, by position. */
    findSubCategories(
        userId: string,
        areaIds: string[],
        tx?: IDatabaseTransactionClient,
    ): Promise<ISubCategory[]>;
    /** `null` when an active area of the user already has the name. */
    create(
        userId: string,
        values: IAreasCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAreas | null>;
    update(
        userId: string,
        id: string,
        changes: IAreasChange,
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    /** Sets each area's position to its index in `orderedIds`. */
    setPositions(
        userId: string,
        orderedIds: string[],
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    /** Makes the area's sub-categories exactly `items`, in order: missing ids are deleted, items without id created. */
    replaceSubCategories(
        userId: string,
        areaId: string,
        items: ISubCategoryInput[],
        tx?: IDatabaseTransactionClient,
    ): Promise<void>;
    /** Every row this module stores for the user, keyed by table name (account export; unbounded by design, one user). */
    findAllForExport(userId: string): Promise<IDatabaseTableRows>;
}
