import type { InferSelectModel } from 'drizzle-orm';
import type { daypartsTable } from '@modules/dayparts/tables/dayparts.table';

export type IDayparts = InferSelectModel<typeof daypartsTable>;

/** Which block of which day. */
export type IDaypartsKey = Pick<IDayparts, 'userId' | 'localDate' | 'block'>;

export type IDaypartsSave = Omit<IDayparts, 'createdAt' | 'updatedAt'>;
