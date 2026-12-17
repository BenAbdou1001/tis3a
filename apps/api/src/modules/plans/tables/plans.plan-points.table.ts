import { sql } from 'drizzle-orm';
import {
    check,
    pgTable,
    primaryKey,
    smallint,
    uuid,
} from 'drizzle-orm/pg-core';
import { areasTable } from '@modules/areas/tables/areas.table';
import { weeklyPlansTable } from '@modules/plans/tables/plans.weekly-plans.table';
import { usersTable } from '@modules/users/tables/users.table';

export const planPointsTable = pgTable(
    'plan_points',
    {
        planId: uuid('plan_id')
            .notNull()
            .references(() => weeklyPlansTable.id, { onDelete: 'cascade' }),
        areaId: uuid('area_id')
            .notNull()
            .references(() => areasTable.id, { onDelete: 'cascade' }),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        points: smallint('points').notNull(),
    },
    table => [
        primaryKey({ columns: [table.planId, table.areaId] }),
        check('plan_points_points_range', sql`${table.points} between 0 and 9`),
    ],
);
