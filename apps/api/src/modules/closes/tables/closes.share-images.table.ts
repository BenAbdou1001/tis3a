import { SHARE_FORMATS } from '@tis3a/contracts';
import { sql } from 'drizzle-orm';
import {
    check,
    customType,
    date,
    index,
    pgEnum,
    pgTable,
    smallint,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { dailyClosesTable } from '@modules/closes/tables/closes.daily-closes.table';
import { usersTable } from '@modules/users/tables/users.table';

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
    dataType: () => 'bytea',
});

export const shareFormatEnum = pgEnum('share_format_enum', SHARE_FORMATS);
export const shareStatusEnum = pgEnum('share_status_enum', [
    'pending',
    'ready',
    'failed',
]);

/** The render queue and its results (D-09): a row is rendered by the worker, retried, then purged after 24 h. */
export const shareImagesTable = pgTable(
    'share_images',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        /** The closed day it shows, or else the week. */
        closeId: uuid('close_id').references(() => dailyClosesTable.id, {
            onDelete: 'cascade',
        }),
        weekStart: date('week_start'),
        weekEnd: date('week_end'),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        format: shareFormatEnum('format').notNull(),
        status: shareStatusEnum('status').notNull().default('pending'),
        attempts: smallint('attempts').notNull().default(0),
        png: bytea('png'),
        error: text('error'),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        index('share_images_close_id_format_idx').on(
            table.closeId,
            table.format,
        ),
        index('share_images_pending_idx')
            .on(table.createdAt)
            .where(sql`${table.status} = 'pending'`),
        check(
            'share_images_subject_check',
            sql`num_nonnulls(${table.closeId}, ${table.weekStart}) = 1 and (${table.weekStart} is null) = (${table.weekEnd} is null)`,
        ),
    ],
);
