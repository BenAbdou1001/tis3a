import {
    boolean,
    integer,
    pgTable,
    smallint,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { subCategoriesTable } from '@modules/areas/tables/areas.sub-categories.table';
import { areasTable } from '@modules/areas/tables/areas.table';
import { blockEnum } from '@modules/blocks/tables/blocks.block-settings.table';
import { tasksTable } from '@modules/tasks/tables/tasks.table';
import { usersTable } from '@modules/users/tables/users.table';

/** One running timer per user (A2.6). */
export const activeTimersTable = pgTable('active_timers', {
    userId: uuid('user_id')
        .primaryKey()
        .references(() => usersTable.id, { onDelete: 'cascade' }),
    areaId: uuid('area_id')
        .notNull()
        .references(() => areasTable.id, { onDelete: 'cascade' }),
    subCategoryId: uuid('sub_category_id').references(
        () => subCategoriesTable.id,
        { onDelete: 'set null' },
    ),
    taskId: uuid('task_id').references(() => tasksTable.id, {
        onDelete: 'set null',
    }),
    block: blockEnum('block').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    targetMinutes: smallint('target_minutes'),
    pausedAt: timestamp('paused_at', { withTimezone: true }),
    pausedSeconds: integer('paused_seconds').notNull().default(0),
    oneOff: boolean('one_off').notNull().default(false),
    /** Set when a stop under 300 s discarded the timer: it is hidden, and restorable for 5 s with `restoreToken`. */
    discardedAt: timestamp('discarded_at', { withTimezone: true }),
    restoreToken: uuid('restore_token'),
    /** A2.9: sha256 of the one-tap tokens the last reminder carried; each works once, until `actionTokensExpireAt`. */
    pauseTokenHash: text('pause_token_hash'),
    stopTokenHash: text('stop_token_hash'),
    actionTokensExpireAt: timestamp('action_tokens_expire_at', {
        withTimezone: true,
    }),
    createdAt: timestamp('created_at', { withTimezone: true })
        .notNull()
        .defaultNow(),
});
