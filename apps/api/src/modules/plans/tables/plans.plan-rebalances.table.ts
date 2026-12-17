import {
    date,
    index,
    jsonb,
    pgTable,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { weeklyPlansTable } from '@modules/plans/tables/plans.weekly-plans.table';
import { usersTable } from '@modules/users/tables/users.table';

export const planRebalancesTable = pgTable(
    'plan_rebalances',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        planId: uuid('plan_id')
            .notNull()
            .references(() => weeklyPlansTable.id, { onDelete: 'cascade' }),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        effectiveDate: date('effective_date').notNull(),
        appliedAt: timestamp('applied_at', { withTimezone: true }).notNull(),
        before: jsonb('before').$type<Record<string, number>>().notNull(),
        after: jsonb('after').$type<Record<string, number>>().notNull(),
    },
    table => [
        index('plan_rebalances_plan_id_applied_at_idx').on(
            table.planId,
            table.appliedAt,
        ),
    ],
);
