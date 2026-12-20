import type { IDatabaseTableRows } from '@common/database/interfaces/database.interface';

/** Every row a user owns, keyed by table name, and the date that names the file. */
export interface IAccountExport {
    date: string;
    tables: IDatabaseTableRows;
}

/** The part of the Express response that clears cookies. */
export interface IAccountCookieWriter {
    clearCookie(name: string, options: object): unknown;
}
