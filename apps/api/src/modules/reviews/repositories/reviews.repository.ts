import { and, eq, inArray } from 'drizzle-orm';
import { Injectable } from '@nestjs/common';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IReviews,
    IReviewsCreate,
} from '@modules/reviews/interfaces/reviews.interface';
import type { IReviewsRepository } from '@modules/reviews/interfaces/reviews.repository.interface';
import { weeklyReviewsTable } from '@modules/reviews/tables/reviews.weekly-reviews.table';

@Injectable()
export class ReviewsRepository implements IReviewsRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async create(
        userId: string,
        values: IReviewsCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IReviews | null> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(weeklyReviewsTable)
            .values({ ...values, userId })
            .onConflictDoNothing()
            .returning();

        return rows[0] ?? null;
    }

    async findVerdicts(
        userId: string,
        planIds: string[],
    ): Promise<Pick<IReviews, 'planId' | 'verdict'>[]> {
        return this.databaseService.client
            .select({
                planId: weeklyReviewsTable.planId,
                verdict: weeklyReviewsTable.verdict,
            })
            .from(weeklyReviewsTable)
            .where(
                and(
                    eq(weeklyReviewsTable.userId, userId),
                    inArray(weeklyReviewsTable.planId, planIds),
                ),
            );
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            weekly_reviews: await db
                .select()
                .from(weeklyReviewsTable)
                .where(eq(weeklyReviewsTable.userId, userId)),
        };
    }
}
