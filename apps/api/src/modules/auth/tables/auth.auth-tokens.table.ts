import {
    index,
    pgEnum,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { usersTable } from '@modules/users/tables/users.table';

export const authTokenPurposeEnum = pgEnum('auth_token_purpose_enum', [
    'password_reset',
    'email_verification',
]);

export const authTokensTable = pgTable(
    'auth_tokens',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        purpose: authTokenPurposeEnum('purpose').notNull(),
        tokenHash: text('token_hash').notNull().unique(),
        expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
        usedAt: timestamp('used_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        index('auth_tokens_user_id_purpose_idx').on(
            table.userId,
            table.purpose,
        ),
    ],
);
