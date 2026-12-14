import type { ConfigService } from '@nestjs/config';
import { GeocodingRateLimitedException } from '@common/geocoding/exceptions/geocoding.rate-limited.exception';
import { GeocodingUnavailableException } from '@common/geocoding/exceptions/geocoding.unavailable.exception';
import { GeocodingService } from '@common/geocoding/services/geocoding.service';

const algiers = {
    lat: '36.7538',
    lon: '3.0588',
    name: 'Algiers',
    display_name: 'Algiers, Algeria',
    address: { city: 'Algiers', country: 'Algeria', country_code: 'dz' },
};

const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status });

describe('GeocodingService', () => {
    const fetchMock = vi.fn();
    const configService = {
        getOrThrow: () => ({
            baseUrl: 'https://nominatim.test',
            userAgent: 'tis3a-test/1.0 (test@example.com)',
            timeoutMs: 5000,
        }),
    } as unknown as ConfigService;
    let service: GeocodingService;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.stubGlobal('fetch', fetchMock);
        fetchMock.mockReset();
        service = new GeocodingService(configService);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('maps a search answer to places with the time zone and sends the identifying User-Agent', async () => {
        fetchMock.mockResolvedValue(json([algiers, { lat: 'x' }]));

        const places = await service.search('algiers', 'ar');

        expect(places).toEqual([
            {
                displayName: 'Algiers, Algeria',
                city: 'Algiers',
                country: 'Algeria',
                countryCode: 'DZ',
                lat: 36.7538,
                lng: 3.0588,
                timezone: 'Africa/Algiers',
            },
        ]);
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toContain('https://nominatim.test/search?');
        expect(url).toContain('accept-language=ar');
        expect(url).toContain('limit=8');
        expect(init.headers).toMatchObject({
            'User-Agent': 'tis3a-test/1.0 (test@example.com)',
        });
    });

    it('spaces two simultaneous searches at least 1 s apart', async () => {
        const startedAt: number[] = [];
        fetchMock.mockImplementation(() => {
            startedAt.push(Date.now());
            return Promise.resolve(json([]));
        });

        const both = Promise.all([
            service.search('algiers', 'ar'),
            service.search('oran', 'ar'),
            service.reverse(36.75, 3.05, 'ar'),
        ]);
        await vi.advanceTimersByTimeAsync(3000);
        await both;

        expect(startedAt).toHaveLength(3);
        expect(startedAt[1] - startedAt[0]).toBeGreaterThanOrEqual(1000);
        expect(startedAt[2] - startedAt[1]).toBeGreaterThanOrEqual(1000);
    });

    it('retries once on a 5xx, also 1 s later', async () => {
        const startedAt: number[] = [];
        fetchMock.mockImplementation(() => {
            startedAt.push(Date.now());
            return Promise.resolve(
                startedAt.length === 1 ? json({}, 502) : json([algiers]),
            );
        });

        const pending = service.search('algiers', 'ar');
        await vi.advanceTimersByTimeAsync(1000);

        expect(await pending).toHaveLength(1);
        expect(startedAt[1] - startedAt[0]).toBeGreaterThanOrEqual(1000);
    });

    it('is unavailable after two 5xx, on a 4xx, on a network error and on a malformed body', async () => {
        fetchMock.mockResolvedValueOnce(json({}, 503));
        fetchMock.mockResolvedValueOnce(json({}, 503));
        const twice = expect(service.search('a1', 'ar')).rejects.toThrow(
            GeocodingUnavailableException,
        );
        await vi.advanceTimersByTimeAsync(2000);
        await twice;
        expect(fetchMock).toHaveBeenCalledTimes(2);

        fetchMock.mockResolvedValueOnce(json({}, 429));
        const refused = expect(service.search('a2', 'ar')).rejects.toThrow(
            GeocodingUnavailableException,
        );
        await vi.advanceTimersByTimeAsync(2000);
        await refused;
        expect(fetchMock).toHaveBeenCalledTimes(3);

        fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
        const down = expect(service.search('a3', 'ar')).rejects.toThrow(
            GeocodingUnavailableException,
        );
        await vi.advanceTimersByTimeAsync(2000);
        await down;

        fetchMock.mockResolvedValueOnce(json({ not: 'a list' }));
        const malformed = expect(service.search('a4', 'ar')).rejects.toThrow(
            GeocodingUnavailableException,
        );
        await vi.advanceTimersByTimeAsync(2000);
        await malformed;
    });

    it('reverses to one place, or null when Nominatim finds nothing', async () => {
        fetchMock.mockResolvedValueOnce(json(algiers));
        fetchMock.mockResolvedValueOnce(json({ error: 'Unable to geocode' }));

        const found = service.reverse(36.754, 3.059, 'fr');
        await vi.advanceTimersByTimeAsync(0);
        expect((await found)?.city).toBe('Algiers');
        expect(fetchMock.mock.calls[0][0]).toContain('lat=36.754');

        const nothing = service.reverse(0, 0, 'fr');
        await vi.advanceTimersByTimeAsync(1000);
        expect(await nothing).toBeNull();
    });

    it('refuses a request that would wait more than 5 s in the queue', async () => {
        fetchMock.mockImplementation(() => Promise.resolve(json([])));

        const burst = Array.from({ length: 7 }, (_, i) =>
            service.search(`q${i}`, 'ar').then(
                () => 'ok',
                (error: unknown) => error,
            ),
        );
        await vi.advanceTimersByTimeAsync(6000);
        const outcomes = await Promise.all(burst);

        expect(outcomes.slice(0, 6)).toEqual(Array(6).fill('ok'));
        expect(outcomes[6]).toBeInstanceOf(GeocodingRateLimitedException);
        expect(fetchMock).toHaveBeenCalledTimes(6);
    });
});
