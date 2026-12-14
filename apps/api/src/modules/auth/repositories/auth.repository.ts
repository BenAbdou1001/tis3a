import { Injectable } from '@nestjs/common';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IAuthRefreshToken,
    IAuthRefreshTokenCreate,
    IAuthToken,
    IAuthTokenCreate,
    IAuthTokenPurpose,
} from '@modules/auth/interfaces/auth.interface';
import type { IAuthRepository } from '@modules/auth/interfaces/auth.repository.interface';
import { authTokensTable } from '@modules/auth/tables/auth.auth-tokens.table';
import { refreshTokensTable } from '@modules/auth/tables/auth.refresh-tokens.table';

@Injectable()
export class AuthRepository implements IAuthRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async insertRefreshToken(
        values: IAuthRefreshTokenCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAuthRefreshToken> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(refreshTokensTable)
            .values(values)
            .returning();

        return rows[0] as IAuthRefreshToken;
    }

    async revokeActiveRefreshToken(
        tokenHash: string,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAuthRefreshToken | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(refreshTokensTable)
            .set({ revokedAt: now })
            .where(
                and(
                    eq(refreshTokensTable.tokenHash, tokenHash),
                    isNull(refreshTokensTable.revokedAt),
                    gt(refreshTokensTable.expiresAt, now),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }

    async findOneRefreshTokenByHash(
        tokenHash: string,
    ): Promise<IAuthRefreshToken | null> {
        const rows = await this.databaseService.client
            .select()
            .from(refreshTokensTable)
            .where(eq(refreshTokensTable.tokenHash, tokenHash))
            .limit(1);

        return rows[0] ?? null;
    }

    async revokeFamily(
        userId: string,
        familyId: string,
        now: Date,
    ): Promise<number> {
        const rows = await this.databaseService.client
            .update(refreshTokensTable)
            .set({ revokedAt: now })
            .where(
                and(
                    eq(refreshTokensTable.userId, userId),
                    eq(refreshTokensTable.familyId, familyId),
                    isNull(refreshTokensTable.revokedAt),
                ),
            )
            .returning({ id: refreshTokensTable.id });

        return rows.length;
    }

    async revokeAllRefreshTokens(
        userId: string,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<number> {
        const rows = await (tx ?? this.databaseService.client)
            .update(refreshTokensTable)
            .set({ revokedAt: now })
            .where(
                and(
                    eq(refreshTokensTable.userId, userId),
                    isNull(refreshTokensTable.revokedAt),
                ),
            )
            .returning({ id: refreshTokensTable.id });

        return rows.length;
    }

    async insertAuthToken(
        values: IAuthTokenCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAuthToken> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(authTokensTable)
            .values(values)
            .returning();

        return rows[0] as IAuthToken;
    }

    async voidOpenAuthTokens(
        userId: string,
        purpose: IAuthTokenPurpose,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<number> {
        const rows = await (tx ?? this.databaseService.client)
            .update(authTokensTable)
            .set({ usedAt: now })
            .where(
                and(
                    eq(authTokensTable.userId, userId),
                    eq(authTokensTable.purpose, purpose),
                    isNull(authTokensTable.usedAt),
                ),
            )
            .returning({ id: authTokensTable.id });

        return rows.length;
    }

    async consumeAuthToken(
        tokenHash: string,
        purpose: IAuthTokenPurpose,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<IAuthToken | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(authTokensTable)
            .set({ usedAt: now })
            .where(
                and(
                    eq(authTokensTable.tokenHash, tokenHash),
                    eq(authTokensTable.purpose, purpose),
                    isNull(authTokensTable.usedAt),
                    gt(authTokensTable.expiresAt, now),
                ),
            )
            .returning();

        return rows[0] ?? null;
    }
}
