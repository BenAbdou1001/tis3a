import { existsSync, readdirSync, writeSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

// Runs every dist/migration/<name>.util.js `seed(db)` export, in file-name order. Seeds are idempotent and
// never run at boot (guides/backend/database-drizzle.md). Build first: pnpm --filter @tis3a/api db:seed.
const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '..');
const envFile = resolve(appRoot, '.env');
if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
}

const url = process.env.DATABASE_URL;
if (!url) {
    writeSync(2, '\n[seed] DATABASE_URL is not set\n\n');
    process.exit(1);
}

const dir = resolve(appRoot, 'dist/migration');
const files = existsSync(dir)
    ? readdirSync(dir)
          .filter(f => f.endsWith('.util.js'))
          .sort()
    : [];
const pool = new Pool({ connectionString: url });
try {
    for (const file of files) {
        const { seed } = await import(pathToFileURL(resolve(dir, file)).href);
        if (typeof seed === 'function') {
            await seed(drizzle(pool));
            writeSync(1, `[seed] ${file} applied\n`);
        }
    }
    if (!files.length) writeSync(1, '[seed] nothing to seed\n');
} finally {
    await pool.end();
}
