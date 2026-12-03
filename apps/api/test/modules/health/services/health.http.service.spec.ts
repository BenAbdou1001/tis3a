import type { HealthDomain } from '@modules/health/domains/health.domain';
import { HealthNotReadyException } from '@modules/health/exceptions/health.not-ready.exception';
import { HealthHttpService } from '@modules/health/services/health.http.service';

describe('HealthHttpService', () => {
    const healthDomain = { assertReady: vi.fn() };
    const service = new HealthHttpService(
        healthDomain as unknown as HealthDomain,
    );

    beforeEach(() => vi.resetAllMocks());

    it('answers live without touching the domain', () => {
        expect(service.live()).toEqual({ status: 'ok' });
        expect(healthDomain.assertReady).not.toHaveBeenCalled();
    });

    it('answers ready once the domain confirms the database', async () => {
        healthDomain.assertReady.mockResolvedValue(undefined);

        await expect(service.ready()).resolves.toEqual({ status: 'ok' });
    });

    it('lets the not-ready exception through', async () => {
        healthDomain.assertReady.mockRejectedValue(
            new HealthNotReadyException(),
        );

        await expect(service.ready()).rejects.toThrow(HealthNotReadyException);
    });
});
