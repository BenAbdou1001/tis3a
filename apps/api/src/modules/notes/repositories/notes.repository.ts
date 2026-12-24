import { Injectable } from '@nestjs/common';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    INotes,
    INotesChange,
    INotesCreate,
} from '@modules/notes/interfaces/notes.interface';
import type { INotesRepository } from '@modules/notes/interfaces/notes.repository.interface';
import { notesTable } from '@modules/notes/tables/notes.table';

@Injectable()
export class NotesRepository implements INotesRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findOpen(
        userId: string,
        limit: number,
        tx?: IDatabaseTransactionClient,
    ): Promise<INotes[]> {
        return (tx ?? this.databaseService.client)
            .select()
            .from(notesTable)
            .where(
                and(eq(notesTable.userId, userId), isNull(notesTable.doneAt)),
            )
            .orderBy(desc(notesTable.createdAt), desc(notesTable.id))
            .limit(limit);
    }

    async findOneById(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<INotes | null> {
        const query = (tx ?? this.databaseService.client)
            .select()
            .from(notesTable)
            .where(and(eq(notesTable.userId, userId), eq(notesTable.id, id)));
        const rows = await (tx ? query.for('update') : query);

        return rows[0] ?? null;
    }

    async create(
        userId: string,
        values: INotesCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<INotes> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(notesTable)
            .values({ ...values, userId })
            .returning();

        return rows[0] as INotes;
    }

    async update(
        userId: string,
        id: string,
        changes: INotesChange,
        tx?: IDatabaseTransactionClient,
    ): Promise<INotes | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(notesTable)
            .set({ ...changes, updatedAt: sql`now()` })
            .where(and(eq(notesTable.userId, userId), eq(notesTable.id, id)))
            .returning();

        return rows[0] ?? null;
    }

    async delete(
        userId: string,
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<boolean> {
        const rows = await (tx ?? this.databaseService.client)
            .delete(notesTable)
            .where(and(eq(notesTable.userId, userId), eq(notesTable.id, id)))
            .returning({ id: notesTable.id });

        return rows.length > 0;
    }

    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .delete(notesTable)
            .where(eq(notesTable.userId, userId));
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        return {
            notes: await this.databaseService.client
                .select()
                .from(notesTable)
                .where(eq(notesTable.userId, userId)),
        };
    }
}
