import {
    boolean,
    date,
    index,
    pgTable,
    primaryKey,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { habitsTable } from '@modules/habits/tables/habits.table';
import { usersTable } from '@modules/users/tables/users.table';

export const habitChecksTable = pgTable(
    'habit_checks',
    {
        habitId: uuid('habit_id')
            .notNull()
            .references(() => habitsTable.id, { onDelete: 'cascade' }),
        localDate: date('local_date').notNull(),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        checkedAt: timestamp('checked_at', { withTimezone: true }).notNull(),
        late: boolean('late').notNull(),
    },
    table => [
        primaryKey({ columns: [table.habitId, table.localDate] }),
        index('habit_checks_user_id_local_date_idx').on(
            table.userId,
            table.localDate,
        ),
    ],
);
