import { sql } from 'drizzle-orm';
import { check, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const usersTable = pgTable(
    'users',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        email: text('email').notNull().unique(),
        emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
        displayName: text('display_name').notNull(),
        avatarUrl: text('avatar_url'),
        googleSub: text('google_sub').unique(),
        passwordHash: text('password_hash'),
        locale: text('locale').notNull().default('ar'),
        onboardedAt: timestamp('onboarded_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        check(
            'users_email_lowercase',
            sql`${table.email} = lower(${table.email})`,
        ),
        check(
            'users_display_name_length',
            sql`char_length(${table.displayName}) between 1 and 80`,
        ),
    ],
);
