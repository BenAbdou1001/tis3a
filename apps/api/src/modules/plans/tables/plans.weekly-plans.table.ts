import { sql } from 'drizzle-orm';
import {
    check,
    date,
    pgEnum,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
} from 'drizzle-orm/pg-core';
import { usersTable } from '@modules/users/tables/users.table';

export const scheduleModeEnum = pgEnum('schedule_mode_enum', [
    'arrange',
    'own',
]);

export const planStatusEnum = pgEnum('plan_status_enum', ['active', 'wrapped']);

export const weeklyPlansTable = pgTable(
    'weekly_plans',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        weekStart: date('week_start').notNull(),
        goalText: text('goal_text').notNull(),
        scheduleMode: scheduleModeEnum('schedule_mode').notNull(),
        status: planStatusEnum('status').notNull().default('active'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        check(
            'weekly_plans_goal_text_length',
            sql`char_length(${table.goalText}) between 10 and 200`,
        ),
        uniqueIndex('weekly_plans_user_id_week_start_idx').on(
            table.userId,
            table.weekStart,
        ),
    ],
);
