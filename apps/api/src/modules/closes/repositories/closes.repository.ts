import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { Injectable } from '@nestjs/common';
import type { ShareFormat } from '@tis3a/contracts';
import {
    and,
    asc,
    between,
    desc,
    eq,
    getTableColumns,
    gt,
    isNull,
    lt,
    ne,
    sql,
} from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    ICloses,
    IClosesCreate,
    IClosesShareImageRow,
    IClosesShareSubject,
} from '@modules/closes/interfaces/closes.interface';
import type { IClosesRepository } from '@modules/closes/interfaces/closes.repository.interface';
import { dailyClosesTable } from '@modules/closes/tables/closes.daily-closes.table';
import { shareImagesTable } from '@modules/closes/tables/closes.share-images.table';

// Every column but the PNG bytes.
const { png: _png, ...imageRow } = getTableColumns(shareImagesTable);

@Injectable()
export class ClosesRepository implements IClosesRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    /** Only the run that holds the claim writes: a late result of an older attempt changes nothing. */
    private claimedBy(id: string, attempts: number): SQL | undefined {
        return and(
            eq(shareImagesTable.id, id),
            eq(shareImagesTable.status, 'pending'),
            eq(shareImagesTable.attempts, attempts),
        );
    }

    private async findOne(
        userId: string,
        match: ReturnType<typeof eq>,
    ): Promise<ICloses | null> {
        const rows = await this.databaseService.client
            .select()
            .from(dailyClosesTable)
            .where(
                and(
                    eq(dailyClosesTable.userId, userId),
                    isNull(dailyClosesTable.undoneAt),
                    match,
                ),
            )
            .limit(1);

        return rows[0] ?? null;
    }

    async findOneById(userId: string, id: string): Promise<ICloses | null> {
        return this.findOne(userId, eq(dailyClosesTable.id, id));
    }

    async findOneByDate(
        userId: string,
        localDate: string,
    ): Promise<ICloses | null> {
        return this.findOne(userId, eq(dailyClosesTable.localDate, localDate));
    }

    async findNotes(
        userId: string,
        from: string,
        to: string,
    ): Promise<Pick<ICloses, 'localDate' | 'note'>[]> {
        return this.databaseService.client
            .select({
                localDate: dailyClosesTable.localDate,
                note: dailyClosesTable.note,
            })
            .from(dailyClosesTable)
            .where(
                and(
                    eq(dailyClosesTable.userId, userId),
                    isNull(dailyClosesTable.undoneAt),
                    between(dailyClosesTable.localDate, from, to),
                ),
            );
    }

    async create(
        userId: string,
        values: IClosesCreate,
    ): Promise<ICloses | null> {
        const rows = await this.databaseService.client
            .insert(dailyClosesTable)
            .values({ ...values, userId })
            .onConflictDoNothing({
                target: [dailyClosesTable.userId, dailyClosesTable.localDate],
                where: sql`${dailyClosesTable.undoneAt} is null`,
            })
            .returning();

        return rows[0] ?? null;
    }

    async undo(userId: string, id: string, at: Date): Promise<void> {
        await this.databaseService.client
            .update(dailyClosesTable)
            .set({ undoneAt: at })
            .where(
                and(
                    eq(dailyClosesTable.userId, userId),
                    eq(dailyClosesTable.id, id),
                    isNull(dailyClosesTable.undoneAt),
                ),
            );
    }

    async findLatestImage(
        userId: string,
        subject: IClosesShareSubject,
        format: ShareFormat,
        since: Date,
    ): Promise<IClosesShareImageRow | null> {
        const rows = await this.databaseService.client
            .select(imageRow)
            .from(shareImagesTable)
            .where(
                and(
                    eq(shareImagesTable.userId, userId),
                    'closeId' in subject
                        ? eq(shareImagesTable.closeId, subject.closeId)
                        : eq(shareImagesTable.weekStart, subject.weekStart),
                    eq(shareImagesTable.format, format),
                    ne(shareImagesTable.status, 'failed'),
                    gt(shareImagesTable.createdAt, since),
                ),
            )
            .orderBy(desc(shareImagesTable.createdAt))
            .limit(1);

        return rows[0] ?? null;
    }

    async findImage(
        userId: string,
        id: string,
    ): Promise<IClosesShareImageRow | null> {
        const rows = await this.databaseService.client
            .select(imageRow)
            .from(shareImagesTable)
            .where(
                and(
                    eq(shareImagesTable.userId, userId),
                    eq(shareImagesTable.id, id),
                ),
            )
            .limit(1);

        return rows[0] ?? null;
    }

    async createImage(
        userId: string,
        subject: IClosesShareSubject,
        format: ShareFormat,
        createdAt: Date,
    ): Promise<IClosesShareImageRow> {
        const rows = await this.databaseService.client
            .insert(shareImagesTable)
            .values({ ...subject, userId, format, createdAt })
            .returning(imageRow);

        return rows[0] as IClosesShareImageRow;
    }

    async findDueImages(limit: number): Promise<IClosesShareImageRow[]> {
        return this.databaseService.client
            .select(imageRow)
            .from(shareImagesTable)
            .where(eq(shareImagesTable.status, 'pending'))
            .orderBy(asc(shareImagesTable.createdAt))
            .limit(limit);
    }

    async claimImage(
        id: string,
        attempts: number,
    ): Promise<IClosesShareImageRow | null> {
        const rows = await this.databaseService.client
            .update(shareImagesTable)
            .set({ attempts: sql`${shareImagesTable.attempts} + 1` })
            .where(
                and(
                    eq(shareImagesTable.id, id),
                    eq(shareImagesTable.status, 'pending'),
                    eq(shareImagesTable.attempts, attempts),
                ),
            )
            .returning(imageRow);

        return rows[0] ?? null;
    }

    async completeImage(
        id: string,
        attempts: number,
        png: Buffer,
    ): Promise<void> {
        await this.databaseService.client
            .update(shareImagesTable)
            .set({ status: 'ready', png, error: null })
            .where(this.claimedBy(id, attempts));
    }

    async failImage(
        id: string,
        attempts: number,
        error: string,
        failed: boolean,
    ): Promise<void> {
        await this.databaseService.client
            .update(shareImagesTable)
            .set({ error, ...(failed ? { status: 'failed' as const } : {}) })
            .where(this.claimedBy(id, attempts));
    }

    async findImagePng(id: string): Promise<Buffer | null> {
        const rows = await this.databaseService.client
            .select({ png: shareImagesTable.png })
            .from(shareImagesTable)
            // An image of a week has no close.
            .leftJoin(
                dailyClosesTable,
                eq(dailyClosesTable.id, shareImagesTable.closeId),
            )
            .where(
                and(
                    eq(shareImagesTable.id, id),
                    eq(shareImagesTable.status, 'ready'),
                    isNull(dailyClosesTable.undoneAt),
                ),
            )
            .limit(1);

        return rows[0]?.png ?? null;
    }

    async purgeExpiredImages(before: Date): Promise<number> {
        const rows = await this.databaseService.client
            .delete(shareImagesTable)
            .where(lt(shareImagesTable.createdAt, before))
            .returning({ id: shareImagesTable.id });

        return rows.length;
    }

    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        const db = tx ?? this.databaseService.client;
        await db
            .delete(shareImagesTable)
            .where(eq(shareImagesTable.userId, userId));
        await db
            .delete(dailyClosesTable)
            .where(eq(dailyClosesTable.userId, userId));
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            daily_closes: await db
                .select()
                .from(dailyClosesTable)
                .where(eq(dailyClosesTable.userId, userId)),
        };
    }
}
