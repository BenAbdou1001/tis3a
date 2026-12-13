import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IUsers,
    IUsersCreate,
    IUsersProfileUpdate,
    IUsersSettings,
    IUsersSettingsUpdate,
    IUsersWithSettings,
} from '@modules/users/interfaces/users.interface';
import type { IUsersRepository } from '@modules/users/interfaces/users.repository.interface';
import { usersTable } from '@modules/users/tables/users.table';
import { userSettingsTable } from '@modules/users/tables/users.user-settings.table';

@Injectable()
export class UsersRepository implements IUsersRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    private async findOneWhere(
        where: SQL,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersWithSettings | null> {
        const rows = await (tx ?? this.databaseService.client)
            .select({ user: usersTable, settings: userSettingsTable })
            .from(usersTable)
            .innerJoin(
                userSettingsTable,
                eq(userSettingsTable.userId, usersTable.id),
            )
            .where(where)
            .limit(1);

        return rows[0] ?? null;
    }

    private async updateUser(
        userId: string,
        values: Partial<IUsers>,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(usersTable)
            .set({ ...values, updatedAt: new Date() })
            .where(eq(usersTable.id, userId))
            .returning();

        return rows[0] ?? null;
    }

    async findOneById(
        id: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersWithSettings | null> {
        return this.findOneWhere(eq(usersTable.id, id), tx);
    }

    async findOneByEmail(
        email: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersWithSettings | null> {
        return this.findOneWhere(eq(usersTable.email, email.toLowerCase()), tx);
    }

    async findOneByGoogleSub(
        googleSub: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersWithSettings | null> {
        return this.findOneWhere(eq(usersTable.googleSub, googleSub), tx);
    }

    async create(
        values: IUsersCreate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersWithSettings | null> {
        const db = tx ?? this.databaseService.client;
        const users = await db
            .insert(usersTable)
            .values({ ...values, email: values.email.toLowerCase() })
            .onConflictDoNothing()
            .returning();
        const user = users[0];
        if (!user) {
            return null;
        }
        const settings = await db
            .insert(userSettingsTable)
            .values({ userId: user.id })
            .returning();

        return { user, settings: settings[0] as IUsersSettings };
    }

    async linkGoogle(
        userId: string,
        googleSub: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null> {
        return this.updateUser(userId, { googleSub }, tx);
    }

    async setPassword(
        userId: string,
        passwordHash: string | null,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null> {
        return this.updateUser(userId, { passwordHash }, tx);
    }

    async markEmailVerified(
        userId: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null> {
        return this.updateUser(userId, { emailVerifiedAt: at }, tx);
    }

    async updateProfile(
        userId: string,
        values: IUsersProfileUpdate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null> {
        return this.updateUser(userId, values, tx);
    }

    async updateSettings(
        userId: string,
        values: IUsersSettingsUpdate,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsersSettings | null> {
        const rows = await (tx ?? this.databaseService.client)
            .update(userSettingsTable)
            .set({ ...values, updatedAt: new Date() })
            .where(eq(userSettingsTable.userId, userId))
            .returning();

        return rows[0] ?? null;
    }

    async markOnboarded(
        userId: string,
        at: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null> {
        return this.updateUser(userId, { onboardedAt: at }, tx);
    }
}
