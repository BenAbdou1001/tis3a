import type { ClockService } from '@common/clock/services/clock.service';
import { GeocodingRateLimitedException } from '@common/geocoding/exceptions/geocoding.rate-limited.exception';
import { GeocodingUnavailableException } from '@common/geocoding/exceptions/geocoding.unavailable.exception';
import type { IGeocodingPlace } from '@common/geocoding/interfaces/geocoding.interface';
import type { GeocodingService } from '@common/geocoding/services/geocoding.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { LocationsDomain } from '@modules/locations/domains/locations.domain';
import { LocationsNotFoundException } from '@modules/locations/exceptions/locations.not-found.exception';
import type { LocationsRepository } from '@modules/locations/repositories/locations.repository';
import { LocationsUtil } from '@modules/locations/utils/locations.util';

const place: IGeocodingPlace = {
    displayName: 'Algiers, Algeria',
    city: 'Algiers',
    country: 'Algeria',
    countryCode: 'DZ',
    lat: 36.7538,
    lng: 3.0588,
    timezone: 'Africa/Algiers',
};
const now = new Date('2026-06-21T10:00:00Z');
const entry = (ageDays: number, results = [place]) => ({
    id: 'c1',
    kind: 'search',
    queryKey: 'algiers',
    locale: 'ar',
    results,
    createdAt: new Date(now.getTime() - ageDays * 86400000),
});

describe('LocationsDomain', () => {
    const repository = { findCache: vi.fn(), upsertCache: vi.fn() };
    const geocoding = { search: vi.fn(), reverse: vi.fn() };
    const domain = new LocationsDomain(
        repository as unknown as LocationsRepository,
        geocoding as unknown as GeocodingService,
        new PrayerService(),
        { now: () => now } as unknown as ClockService,
        new LocationsUtil(),
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    describe('search', () => {
        it('serves a fresh cache entry without an outbound request', async () => {
            repository.findCache.mockResolvedValue(entry(3));

            expect(await domain.search('  Algiers ', 'ar')).toEqual([place]);
            expect(repository.findCache).toHaveBeenCalledWith(
                'search',
                'algiers',
                'ar',
            );
            expect(geocoding.search).not.toHaveBeenCalled();
        });

        it('fetches and stores on a miss', async () => {
            repository.findCache.mockResolvedValue(null);
            geocoding.search.mockResolvedValue([place]);

            expect(await domain.search('algiers', 'ar')).toEqual([place]);
            expect(repository.upsertCache).toHaveBeenCalledWith(
                'search',
                'algiers',
                'ar',
                [place],
            );
        });

        it('refreshes an entry older than 30 days', async () => {
            repository.findCache.mockResolvedValue(entry(31, []));
            geocoding.search.mockResolvedValue([place]);

            expect(await domain.search('algiers', 'ar')).toEqual([place]);
            expect(repository.upsertCache).toHaveBeenCalledOnce();
        });

        it('serves the stale entry when Nominatim is down', async () => {
            repository.findCache.mockResolvedValue(entry(60));
            geocoding.search.mockRejectedValue(
                new GeocodingUnavailableException(),
            );

            expect(await domain.search('algiers', 'ar')).toEqual([place]);
            expect(repository.upsertCache).not.toHaveBeenCalled();
        });

        it('serves the stale entry when the queue is full', async () => {
            repository.findCache.mockResolvedValue(entry(60));
            geocoding.search.mockRejectedValue(
                new GeocodingRateLimitedException(),
            );

            expect(await domain.search('algiers', 'ar')).toEqual([place]);
        });

        it('is unavailable when Nominatim is down and nothing is cached', async () => {
            repository.findCache.mockResolvedValue(null);
            geocoding.search.mockRejectedValue(
                new GeocodingUnavailableException(),
            );

            await expect(domain.search('algiers', 'ar')).rejects.toThrow(
                GeocodingUnavailableException,
            );
        });
    });

    describe('reverse', () => {
        it('keys the cache and queries Nominatim at 3 decimals', async () => {
            repository.findCache.mockResolvedValue(null);
            geocoding.reverse.mockResolvedValue(place);

            expect(await domain.reverse(36.75384, 3.05876, 'ar')).toEqual(
                place,
            );
            expect(repository.findCache).toHaveBeenCalledWith(
                'reverse',
                '36.754,3.059',
                'ar',
            );
            expect(geocoding.reverse).toHaveBeenCalledWith(36.754, 3.059, 'ar');
        });

        it('serves the cached place without an outbound request', async () => {
            repository.findCache.mockResolvedValue(entry(1));

            expect(await domain.reverse(36.7538, 3.0588, 'ar')).toEqual(place);
            expect(geocoding.reverse).not.toHaveBeenCalled();
        });

        it('throws LocationsNotFoundException when nothing is there', async () => {
            repository.findCache.mockResolvedValue(null);
            geocoding.reverse.mockResolvedValue(null);

            await expect(domain.reverse(0, 0, 'ar')).rejects.toThrow(
                LocationsNotFoundException,
            );
        });
    });

    describe('preview', () => {
        it("gives Algiers' five times within 1 minute of the prayer kit fixture", () => {
            const { method, times } = domain.preview(
                36.7538,
                3.0588,
                'Africa/Algiers',
                'isna',
            );
            const fixture = ['03:59', '12:50', '16:41', '20:10', '21:40'];
            const minutes = (hhmm: string): number =>
                Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

            expect(method).toBe('isna');
            Object.values(times).forEach((time, i) => {
                expect(time).toMatch(/^\d{2}:\d{2}$/);
                expect(
                    Math.abs(minutes(time) - minutes(fixture[i])),
                ).toBeLessThanOrEqual(1);
            });
        });
    });
});
