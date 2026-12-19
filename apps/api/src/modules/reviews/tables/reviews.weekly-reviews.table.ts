import { pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { weeklyPlansTable } from '@modules/plans/tables/plans.weekly-plans.table';
import { usersTable } from '@modules/users/tables/users.table';

export const verdictEnum = pgEnum('verdict_enum', [
    'achieved',
    'partly',
    'not',
]);

/** One wrap-up per plan: the primary key keeps a week from being completed twice. */
export const weeklyReviewsTable = pgTable('weekly_reviews', {
    planId: uuid('plan_id')
        .primaryKey()
        .references(() => weeklyPlansTable.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
        .notNull()
        .references(() => usersTable.id, { onDelete: 'cascade' }),
    verdict: verdictEnum('verdict').notNull(),
    carriedTaskIds: uuid('carried_task_ids').array().notNull(),
    droppedTaskIds: uuid('dropped_task_ids').array().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
});
