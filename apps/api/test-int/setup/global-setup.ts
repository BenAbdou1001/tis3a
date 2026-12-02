import { existsSync, writeSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import {
    databaseHostOf,
    databaseNameOf,
    readDatabaseUrl,
} from '@testint/support/database-url';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '..', '..');
const localHosts = ['localhost', '127.0.0.1', '::1'];

function fail(message: string): never {
    writeSync(2, `\n[integration] ${message}\n\n`);
    process.exit(1);
}

export async function setup(): Promise<void> {
    const url = readDatabaseUrl();
    const name = databaseNameOf(url);
    if (!name || !name.endsWith('_test')) {
        fail(
            `Refusing to run integration tests: DATABASE_URL_TEST must point at a database whose name ends in _test (got "${name ?? url}").`,
        );
    }

    const host = databaseHostOf(url);
    if (!host || !localHosts.includes(host)) {
        fail(
            `Refusing to drop schemas on host "${host ?? url}": DATABASE_URL_TEST must point at a local database.`,
        );
    }

    const pool = new Pool({
        connectionString: url,
        connectionTimeoutMillis: 5000,
    });
    try {
        await pool.query('SELECT 1');
    } catch (error) {
        const code = (error as { code?: string }).code;
        if (code === '3D000') {
            fail(
                `Database "${name}" does not exist on the server. Start it with: docker compose up -d postgres_test`,
            );
        }
        if (code === '28P01') {
            fail(
                `Authentication failed for "${name}": the credentials in DATABASE_URL_TEST are wrong.`,
            );
        }
        const detail = [code, (error as Error).message]
            .filter(Boolean)
            .join(': ');
        fail(
            `PostgreSQL is not reachable for "${name}". Start it with: docker compose up -d (${detail})`,
        );
    }

    await pool.query('DROP SCHEMA public CASCADE');
    await pool.query('CREATE SCHEMA public');
    await pool.query('DROP SCHEMA IF EXISTS drizzle CASCADE');
    // no tables yet = no migrations yet; drizzle-kit writes meta/_journal.json with the first one
    if (existsSync(resolve(appRoot, 'drizzle/meta/_journal.json'))) {
        await migrate(drizzle(pool), {
            migrationsFolder: resolve(appRoot, 'drizzle'),
        });
    }
    await pool.end();

    writeSync(1, `[integration] "${name}": clean schema, migrations applied\n`);
}
