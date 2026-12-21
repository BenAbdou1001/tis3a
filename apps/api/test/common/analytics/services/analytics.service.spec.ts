import type { ConfigService } from '@nestjs/config';
import { AnalyticsService } from '@common/analytics/services/analytics.service';
import type { IAnalyticsConfig } from '@configs/analytics.config';

describe('AnalyticsService', () => {
    const fetchMock = vi.fn();
    const make = (config: IAnalyticsConfig) =>
        new AnalyticsService({
            getOrThrow: () => config,
        } as unknown as ConfigService);
    const configured = {
        posthogApiKey: 'phx_key',
        posthogProjectId: '42',
        posthogHost: 'https://eu.posthog.com',
    };

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('sends nothing when PostHog is not configured', async () => {
        expect(
            await make({ posthogHost: 'https://eu.posthog.com' }).forget('u1'),
        ).toBe(false);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('calls the configured host (a US Cloud project)', async () => {
        fetchMock.mockResolvedValue({ ok: true, status: 202 });

        await make({
            ...configured,
            posthogHost: 'https://us.posthog.com',
        }).forget('u1');

        expect(fetchMock.mock.calls[0]?.[0]).toBe(
            'https://us.posthog.com/api/projects/42/persons/bulk_delete/',
        );
    });

    it('asks PostHog to delete the person, events and recordings of the distinct id', async () => {
        fetchMock.mockResolvedValue({ ok: true, status: 202 });

        expect(await make(configured).forget('u1')).toBe(true);

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe(
            'https://eu.posthog.com/api/projects/42/persons/bulk_delete/',
        );
        expect(init.method).toBe('POST');
        expect(init.headers).toMatchObject({ Authorization: 'Bearer phx_key' });
        expect(JSON.parse(init.body as string)).toEqual({
            distinct_ids: ['u1'],
            delete_events: true,
            delete_recordings: true,
        });
    });

    it('returns false without throwing when PostHog refuses or is unreachable', async () => {
        fetchMock.mockResolvedValueOnce({ ok: false, status: 401 });
        expect(await make(configured).forget('u1')).toBe(false);

        fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
        expect(await make(configured).forget('u1')).toBe(false);
    });
});
