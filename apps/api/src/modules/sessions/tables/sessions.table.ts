import { sql } from 'drizzle-orm';
import {
    check,
    date,
    index,
    integer,
    pgEnum,
    pgTable,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { SESSION_SOURCES } from '@tis3a/contracts';
import { subCategoriesTable } from '@modules/areas/tables/areas.sub-categories.table';
import { areasTable } from '@modules/areas/tables/areas.table';
import { blockEnum } from '@modules/blocks/tables/blocks.block-settings.table';
import { tasksTable } from '@modules/tasks/tables/tasks.table';
import { usersTable } from '@modules/users/tables/users.table';

export const sessionSourceEnum = pgEnum('session_source_enum', SESSION_SOURCES);

export const sessionsTable = pgTable(
    'sessions',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        userId: uuid('user_id')
            .notNull()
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
        startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
        minutes: integer('minutes').notNull(),
        localDate: date('local_date').notNull(),
        block: blockEnum('block').notNull(),
        source: sessionSourceEnum('source').notNull(),
        deletedAt: timestamp('deleted_at', { withTimezone: true }),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        check(
            'sessions_minutes_range',
            sql`${table.minutes} between 1 and 1440`,
        ),
        index('sessions_user_id_local_date_idx')
            .on(table.userId, table.localDate)
            .where(sql`${table.deletedAt} is null`),
    ],
);
