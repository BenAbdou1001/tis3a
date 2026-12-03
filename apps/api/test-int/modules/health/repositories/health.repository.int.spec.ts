import type { DatabaseService } from '@common/database/services/database.service';
import { HealthRepository } from '@modules/health/repositories/health.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';

describe('HealthRepository.ping', () => {
    it('resolves against a live PostgreSQL', async () => {
        await withIsolatedDatabase(async database => {
            const repository = new HealthRepository(
                database as DatabaseService,
            );

            await expect(repository.ping()).resolves.toBeUndefined();
        });
    });
});
