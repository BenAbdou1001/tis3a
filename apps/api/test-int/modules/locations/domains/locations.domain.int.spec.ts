import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { GeocodingUnavailableException } from '@common/geocoding/exceptions/geocoding.unavailable.exception';
import type { GeocodingService } from '@common/geocoding/services/geocoding.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { LocationsDomain } from '@modules/locations/domains/locations.domain';
import { LocationsRepository } from '@modules/locations/repositories/locations.repository';
import { LocationsUtil } from '@modules/locations/utils/locations.util';
import { withIsolatedDatabase } from '@testint/support/isolation';

const oran = {
    displayName: 'Oran, Algeria',
    city: 'Oran',
    country: 'Algeria',
    countryCode: 'DZ',
    lat: 35.6971,
    lng: -0.6308,
    timezone: 'Africa/Algiers',
};

describe('LocationsDomain cache (PostgreSQL)', () => {
    it('serves a repeated search from the cache, then from the cache again when Nominatim is down', async () => {
        await withIsolatedDatabase(async database => {
            const geocoding = { search: vi.fn(), reverse: vi.fn() };
            const domain = new LocationsDomain(
                new LocationsRepository(database as DatabaseService),
                geocoding as unknown as GeocodingService,
                new PrayerService(),
                { now: () => new Date() } as unknown as ClockService,
                new LocationsUtil(),
            );
            geocoding.search.mockResolvedValue([oran]);

            expect(await domain.search('Oran', 'ar')).toEqual([oran]);
            expect(await domain.search('  oran ', 'ar')).toEqual([oran]);
            expect(geocoding.search).toHaveBeenCalledOnce();

            await database.client.execute(
                "update geocode_cache set created_at = now() - interval '31 days'",
            );
            geocoding.search.mockRejectedValue(
                new GeocodingUnavailableException(),
            );
            expect(await domain.search('oran', 'ar')).toEqual([oran]);
            await expect(domain.search('tlemcen', 'ar')).rejects.toThrow(
                GeocodingUnavailableException,
            );
        });
    });
});
