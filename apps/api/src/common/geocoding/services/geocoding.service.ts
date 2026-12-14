import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GeocodingRateLimitedException } from '@common/geocoding/exceptions/geocoding.rate-limited.exception';
import { GeocodingUnavailableException } from '@common/geocoding/exceptions/geocoding.unavailable.exception';
import type { IGeocodingPlace } from '@common/geocoding/interfaces/geocoding.interface';
import { toPlace } from '@common/geocoding/utils/geocoding.nominatim.util';
import type { IGeocodingConfig } from '@configs/geocoding.config';

/** Nominatim's usage policy: at most one request per second, from one process. */
const MinSpacingMs = 1000;
/** Past this wait a request is refused instead of queued, so a burst cannot back the queue up for minutes. */
const MaxQueueWaitMs = 5000;
const SearchLimit = 8;
/** Zoom 10 answers at city level. */
const ReverseZoom = 10;

const sleep = (ms: number): Promise<void> =>
    new Promise(resolve => setTimeout(resolve, ms));

/** The only place that calls Nominatim. Every outbound request goes through one global 1 req/s queue. */
@Injectable()
export class GeocodingService {
    // ponytail: in-process queue, one API instance; a shared limiter is needed when the API scales out
    private nextSlotAt = 0;

    constructor(private readonly configService: ConfigService) {}

    /** Reserves the next slot synchronously, so concurrent callers queue in arrival order; refuses past a 5 s wait. */
    private async throttle(): Promise<void> {
        const startAt = Math.max(Date.now(), this.nextSlotAt);
        if (startAt - Date.now() > MaxQueueWaitMs) {
            throw new GeocodingRateLimitedException();
        }
        this.nextSlotAt = startAt + MinSpacingMs;
        const wait = startAt - Date.now();
        if (wait > 0) {
            await sleep(wait);
        }
    }

    /** GET with a 5 s timeout and one retry on 5xx. Any other failure is `unavailable`. */
    private async get(
        path: string,
        params: Record<string, string>,
        locale: string,
    ): Promise<unknown> {
        const { baseUrl, userAgent, timeoutMs } =
            this.configService.getOrThrow<IGeocodingConfig>('geocoding');
        const url = `${baseUrl}${path}?${new URLSearchParams({
            ...params,
            format: 'jsonv2',
            addressdetails: '1',
            'accept-language': locale,
        })}`;

        for (let attempt = 1; attempt <= 2; attempt += 1) {
            await this.throttle();
            let response: Response;
            try {
                response = await fetch(url, {
                    headers: {
                        'User-Agent': userAgent,
                        'Accept-Language': locale,
                    },
                    signal: AbortSignal.timeout(timeoutMs),
                });
            } catch {
                throw new GeocodingUnavailableException();
            }
            if (response.status >= 500 && attempt === 1) {
                continue;
            }
            if (!response.ok) {
                throw new GeocodingUnavailableException();
            }
            try {
                return await response.json();
            } catch {
                throw new GeocodingUnavailableException();
            }
        }
        throw new GeocodingUnavailableException();
    }

    /** Up to 8 cities matching `query`, in the language of `locale`. */
    async search(query: string, locale: string): Promise<IGeocodingPlace[]> {
        const body = await this.get(
            '/search',
            { q: query, limit: String(SearchLimit), featureType: 'city' },
            locale,
        );
        if (!Array.isArray(body)) {
            throw new GeocodingUnavailableException();
        }

        return body
            .map(toPlace)
            .filter((place): place is IGeocodingPlace => place !== null);
    }

    /** The city at the coordinates, or `null` when Nominatim knows nothing there (open sea). */
    async reverse(
        lat: number,
        lng: number,
        locale: string,
    ): Promise<IGeocodingPlace | null> {
        const body = await this.get(
            '/reverse',
            { lat: String(lat), lon: String(lng), zoom: String(ReverseZoom) },
            locale,
        );

        return toPlace(body);
    }
}
