import { Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, isNull, notInArray, sql } from 'drizzle-orm';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IAreas,
    IAreasChange,
    IAreasCreate,
    ISubCategory,
    ISubCategoryInput,
} from '@modules/areas/interfaces/areas.interface';
import type { IAreasRepository } from '@modules/areas/interfaces/areas.repository.interface';
import { subCategoriesTable } from '@modules/areas/tables/areas.sub-categories.table';
import { areasTable } from '@modules/areas/tables/areas.table';

@Injectable()
export class AreasRepository implements IAreasRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findActive(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAreas[]> {
        return (tx ?? this.databaseService.client)
            .select()
            .from(areasTable)
            .where(
                and(
                    eq(areasTable.userId, userId),
                    isNull(areasTable.archivedAt),
                ),
            )
            .orderBy(asc(areasTable.position), asc(areasTable.createdAt));
    }

    async findSubCategories(
        userId: string,
        areaIds: string[],
        tx?: IDatabaseTransactionClient,
    ): Promise<ISubCategory[]> {
        if (areaIds.length === 0) {
            return [];
        }

        return (tx ?? this.databaseService.client)
            .select()
            .from(subCategoriesTable)
            .where(
                and(
                    eq(subCategoriesTable.userId, userId),
                    inArray(subCategoriesTable.areaId, areaIds),
                ),
            )
            .orderBy(asc(subCategoriesTable.position));
    }

    async create(
        userId: string,
        values: IAreasCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAreas | null> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(areasTable)
            .values({ ...values, userId })
            .onConflictDoNothing()
            .returning();

        return rows[0] ?? null;
    }

    async update(
        userId: string,
        id: string,
        changes: IAreasChange,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .update(areasTable)
            .set({ ...changes, updatedAt: sql`now()` })
            .where(and(eq(areasTable.userId, userId), eq(areasTable.id, id)));
    }

    async findAll(userId: string): Promise<IAreas[]> {
        return this.databaseService.client
            .select()
            .from(areasTable)
            .where(eq(areasTable.userId, userId))
            .orderBy(asc(areasTable.position), asc(areasTable.createdAt));
    }

    async lockActive(
        userId: string,
        id: string,
        strength: 'update' | 'key share',
        tx: IDatabaseTransactionClient,
    ): Promise<boolean> {
        const rows = await tx
            .select({ id: areasTable.id })
            .from(areasTable)
            .where(
                and(
                    eq(areasTable.userId, userId),
                    eq(areasTable.id, id),
                    isNull(areasTable.archivedAt),
                ),
            )
            .for(strength);

        return rows.length > 0;
    }

    async archive(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .update(areasTable)
            .set({ archivedAt: sql`now()`, updatedAt: sql`now()` })
            .where(
                and(
                    eq(areasTable.userId, userId),
                    eq(areasTable.id, id),
                    isNull(areasTable.archivedAt),
                ),
            );
    }

    async setPositions(
        userId: string,
        orderedIds: string[],
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        const db = tx ?? this.databaseService.client;
        for (const [position, id] of orderedIds.entries()) {
            await db
                .update(areasTable)
                .set({ position, updatedAt: sql`now()` })
                .where(
                    and(eq(areasTable.userId, userId), eq(areasTable.id, id)),
                );
        }
    }

    async replaceSubCategories(
        userId: string,
        areaId: string,
        items: ISubCategoryInput[],
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        const db = tx ?? this.databaseService.client;
        const owned = and(
            eq(subCategoriesTable.userId, userId),
            eq(subCategoriesTable.areaId, areaId),
        );
        const keptIds = items.flatMap(item => item.id ?? []);
        await db
            .delete(subCategoriesTable)
            .where(
                keptIds.length
                    ? and(owned, notInArray(subCategoriesTable.id, keptIds))
                    : owned,
            );
        if (keptIds.length) {
            // Park kept rows on their unique id first, so swapping two names never trips the unique index.
            await db
                .update(subCategoriesTable)
                .set({ name: sql`${subCategoriesTable.id}::text` })
                .where(and(owned, inArray(subCategoriesTable.id, keptIds)));
        }
        for (const [position, item] of items.entries()) {
            if (item.id) {
                await db
                    .update(subCategoriesTable)
                    .set({ name: item.name, position, updatedAt: sql`now()` })
                    .where(and(owned, eq(subCategoriesTable.id, item.id)));
            } else {
                await db
                    .insert(subCategoriesTable)
                    .values({ userId, areaId, name: item.name, position });
            }
        }
    }

    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .delete(areasTable)
            .where(eq(areasTable.userId, userId));
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            areas: await db
                .select()
                .from(areasTable)
                .where(eq(areasTable.userId, userId)),
            sub_categories: await db
                .select()
                .from(subCategoriesTable)
                .where(eq(subCategoriesTable.userId, userId)),
        };
    }
}
