import { pgTable, primaryKey, smallint, uuid } from 'drizzle-orm/pg-core';
import { weeklyPlansTable } from '@modules/plans/tables/plans.weekly-plans.table';
import { tasksTable } from '@modules/tasks/tables/tasks.table';
import { usersTable } from '@modules/users/tables/users.table';

export const planGoalTasksTable = pgTable(
    'plan_goal_tasks',
    {
        planId: uuid('plan_id')
            .notNull()
            .references(() => weeklyPlansTable.id, { onDelete: 'cascade' }),
        taskId: uuid('task_id')
            .notNull()
            .references(() => tasksTable.id, { onDelete: 'cascade' }),
        userId: uuid('user_id')
            .notNull()
            .references(() => usersTable.id, { onDelete: 'cascade' }),
        position: smallint('position').notNull(),
    },
    table => [primaryKey({ columns: [table.planId, table.taskId] })],
);
