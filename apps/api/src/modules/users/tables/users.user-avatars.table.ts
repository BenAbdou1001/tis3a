import {
    customType,
    pgTable,
    timestamp,
    unique,
    uuid,
} from 'drizzle-orm/pg-core';
import { usersTable } from '@modules/users/tables/users.table';

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
    dataType: () => 'bytea',
});

/** The uploaded profile picture (D-09: no object storage). `key` is the unguessable part of its link, new on each upload. */
export const userAvatarsTable = pgTable(
    'user_avatars',
    {
        userId: uuid('user_id')
            .primaryKey()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        key: uuid('key').notNull().defaultRandom(),
        jpeg: bytea('jpeg').notNull(),
        updatedAt: timestamp('updated_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [unique('user_avatars_key_unique').on(table.key)],
);
