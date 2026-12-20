import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

export type IDatabaseClient = NodePgDatabase;

export type IDatabaseTransactionClient = Parameters<
    Parameters<IDatabaseClient['transaction']>[0]
>[0];

/** Rows of several tables keyed by table name (the account export). */
export type IDatabaseTableRows = Record<string, Record<string, unknown>[]>;
