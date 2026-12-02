import { Pool } from 'pg';
import { readDatabaseUrl } from '@testint/support/database-url';

describe('integration setup', () => {
    it('reaches the clean *_test database', async () => {
        const pool = new Pool({ connectionString: readDatabaseUrl() });
        try {
            const result = await pool.query<{ name: string }>(
                'SELECT current_database() AS name',
            );
            expect(result.rows[0]?.name).toMatch(/_test$/);
        } finally {
            await pool.end();
        }
    });
});
