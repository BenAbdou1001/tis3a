import { Injectable } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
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
import { userAvatarsTable } from '@modules/users/tables/users.user-avatars.table';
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
        passwordHash: string,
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
        at: Date | null,
        tx?: IDatabaseTransactionClient,
    ): Promise<IUsers | null> {
        return this.updateUser(userId, { onboardedAt: at }, tx);
    }

    async saveAvatar(
        userId: string,
        jpeg: Buffer,
        tx?: IDatabaseTransactionClient,
    ): Promise<string> {
        const rows = await (tx ?? this.databaseService.client)
            .insert(userAvatarsTable)
            .values({ userId, jpeg })
            .onConflictDoUpdate({
                target: userAvatarsTable.userId,
                set: {
                    jpeg,
                    key: sql`gen_random_uuid()`,
                    updatedAt: sql`now()`,
                },
            })
            .returning({ key: userAvatarsTable.key });

        return rows[0]?.key as string;
    }

    async deleteAvatar(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .delete(userAvatarsTable)
            .where(eq(userAvatarsTable.userId, userId));
    }

    async findAvatar(key: string): Promise<Buffer | null> {
        const rows = await this.databaseService.client
            .select({ jpeg: userAvatarsTable.jpeg })
            .from(userAvatarsTable)
            .where(eq(userAvatarsTable.key, key))
            .limit(1);

        return rows[0]?.jpeg ?? null;
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            // FR-02 / AC-2: the password hash never leaves the database.
            users: (
                await db
                    .select()
                    .from(usersTable)
                    .where(eq(usersTable.id, userId))
            ).map(({ passwordHash: _passwordHash, ...profile }) => profile),
            user_settings: await db
                .select()
                .from(userSettingsTable)
                .where(eq(userSettingsTable.userId, userId)),
            user_avatars: (
                await db
                    .select()
                    .from(userAvatarsTable)
                    .where(eq(userAvatarsTable.userId, userId))
            ).map(({ jpeg, ...avatar }) => ({
                ...avatar,
                // JSON and CSV carry text only.
                jpeg: jpeg.toString('base64'),
            })),
        };
    }

    /** Deletes the user; every owned row goes with it through `ON DELETE CASCADE`. `false` when there was none. */
    async deleteOne(userId: string): Promise<boolean> {
        const rows = await this.databaseService.client
            .delete(usersTable)
            .where(eq(usersTable.id, userId))
            .returning({ id: usersTable.id });

        return rows.length > 0;
    }
}
