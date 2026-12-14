import { Injectable } from '@nestjs/common';
import type { CalcMethod, Prayer } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate } from '@common/clock/utils/clock.util';
import { GeocodingRateLimitedException } from '@common/geocoding/exceptions/geocoding.rate-limited.exception';
import { GeocodingUnavailableException } from '@common/geocoding/exceptions/geocoding.unavailable.exception';
import type { IGeocodingPlace } from '@common/geocoding/interfaces/geocoding.interface';
import { GeocodingService } from '@common/geocoding/services/geocoding.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { LocationsNotFoundException } from '@modules/locations/exceptions/locations.not-found.exception';
import type { ILocationsCacheKind } from '@modules/locations/interfaces/locations.interface';
import { LocationsRepository } from '@modules/locations/repositories/locations.repository';
import { LocationsUtil } from '@modules/locations/utils/locations.util';

@Injectable()
export class LocationsDomain {
    constructor(
        private readonly locationsRepository: LocationsRepository,
        private readonly geocodingService: GeocodingService,
        private readonly prayerService: PrayerService,
        private readonly clockService: ClockService,
        private readonly locationsUtil: LocationsUtil,
    ) {}

    /**
     * Cache first. A stale or missing entry is refreshed from Nominatim; when Nominatim is down a stale entry is
     * served, and with no entry at all the kit's 503 (`unavailable` or `rateLimited`) propagates.
     */
    private async cached(
        kind: ILocationsCacheKind,
        queryKey: string,
        locale: string,
        fetch: () => Promise<IGeocodingPlace[]>,
    ): Promise<IGeocodingPlace[]> {
        const entry = await this.locationsRepository.findCache(
            kind,
            queryKey,
            locale,
        );
        if (
            entry &&
            this.locationsUtil.isFresh(entry.createdAt, this.clockService.now())
        ) {
            return entry.results;
        }
        try {
            const results = await fetch();
            await this.locationsRepository.upsertCache(
                kind,
                queryKey,
                locale,
                results,
            );

            return results;
        } catch (error) {
            if (
                entry &&
                (error instanceof GeocodingUnavailableException ||
                    error instanceof GeocodingRateLimitedException)
            ) {
                return entry.results;
            }
            throw error;
        }
    }

    async search(query: string, locale: string): Promise<IGeocodingPlace[]> {
        return this.cached(
            'search',
            this.locationsUtil.searchKey(query),
            locale,
            () => this.geocodingService.search(query, locale),
        );
    }

    /** The city at the coordinates; two points within the same 3-decimal cell share one answer. */
    async reverse(
        lat: number,
        lng: number,
        locale: string,
    ): Promise<IGeocodingPlace> {
        const [place] = await this.cached(
            'reverse',
            this.locationsUtil.reverseKey(lat, lng),
            locale,
            async () => {
                const found = await this.geocodingService.reverse(
                    this.locationsUtil.roundCoordinate(lat),
                    this.locationsUtil.roundCoordinate(lng),
                    locale,
                );

                return found ? [found] : [];
            },
        );
        if (!place) {
            throw new LocationsNotFoundException();
        }

        return place;
    }

    /** Today's five times (local `HH:MM`) at a candidate location, with the user-independent defaults. */
    preview(
        lat: number,
        lng: number,
        timezone: string,
        method: CalcMethod,
    ): { method: CalcMethod; times: Record<Prayer, string> } {
        const { minutes } = this.prayerService.times({
            lat,
            lng,
            timezone,
            method,
            date: localDate(this.clockService.now(), timezone),
            madhab: 'shafi',
            highLatRule: 'middle_of_the_night',
        });

        return { method, times: this.locationsUtil.formatTimes(minutes) };
    }
}
