import type { DatabaseService } from '@common/database/services/database.service';
import type { IGeocodingPlace } from '@common/geocoding/interfaces/geocoding.interface';
import { LocationsRepository } from '@modules/locations/repositories/locations.repository';
import { withIsolatedDatabase } from '@testint/support/isolation';

const place = (city: string): IGeocodingPlace => ({
    displayName: `${city}, Algeria`,
    city,
    country: 'Algeria',
    countryCode: 'DZ',
    lat: 36.7538,
    lng: 3.0588,
    timezone: 'Africa/Algiers',
});

describe('LocationsRepository (PostgreSQL)', () => {
    const make = (
        database: Pick<DatabaseService, 'client' | 'withTransaction'>,
    ): LocationsRepository =>
        new LocationsRepository(database as DatabaseService);

    it('stores an entry and reads it back by kind, key and locale', async () => {
        await withIsolatedDatabase(async database => {
            const repository = make(database);
            await repository.upsertCache('search', 'algiers', 'ar', [
                place('Algiers'),
            ]);

            const found = await repository.findCache('search', 'algiers', 'ar');
            expect(found?.results).toEqual([place('Algiers')]);
            expect(
                await repository.findCache('search', 'algiers', 'fr'),
            ).toBeNull();
            expect(
                await repository.findCache('reverse', 'algiers', 'ar'),
            ).toBeNull();
        });
    });

    it('refreshes an existing entry in place and resets its age', async () => {
        await withIsolatedDatabase(async database => {
            const repository = make(database);
            await repository.upsertCache('reverse', '36.754,3.059', 'ar', [
                place('Old'),
            ]);
            await database.client.execute(
                "update geocode_cache set created_at = now() - interval '40 days'",
            );

            await repository.upsertCache('reverse', '36.754,3.059', 'ar', [
                place('New'),
            ]);

            const found = await repository.findCache(
                'reverse',
                '36.754,3.059',
                'ar',
            );
            expect(found?.results).toEqual([place('New')]);
            expect(Date.now() - (found?.createdAt.getTime() ?? 0)).toBeLessThan(
                60000,
            );
            const rows = await database.client.execute(
                'select 1 from geocode_cache',
            );
            expect(rows.rows).toHaveLength(1);
        });
    });
});
