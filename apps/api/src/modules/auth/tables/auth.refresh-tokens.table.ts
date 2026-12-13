import { sql } from 'drizzle-orm';
import {
    check,
    index,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { usersTable } from '@modules/users/tables/users.table';

export const refreshTokensTable = pgTable(
    'refresh_tokens',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        familyId: uuid('family_id').notNull(),
        tokenHash: text('token_hash').notNull().unique(),
        clientKind: text('client').notNull(),
        userAgent: text('user_agent'),
        expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
        revokedAt: timestamp('revoked_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        index('refresh_tokens_family_id_idx').on(table.familyId),
        index('refresh_tokens_user_id_idx').on(table.userId),
        check(
            'refresh_tokens_client_valid',
            sql`${table.clientKind} in ('web', 'mobile')`,
        ),
    ],
);
