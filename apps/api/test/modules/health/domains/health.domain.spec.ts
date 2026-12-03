import { HealthDomain } from '@modules/health/domains/health.domain';
import { HealthNotReadyException } from '@modules/health/exceptions/health.not-ready.exception';
import type { HealthRepository } from '@modules/health/repositories/health.repository';

describe('HealthDomain.assertReady', () => {
    const repo = { ping: vi.fn() };
    const domain = new HealthDomain(repo as unknown as HealthRepository);

    beforeEach(() => vi.resetAllMocks());

    it('resolves when the database answers', async () => {
        repo.ping.mockResolvedValue(undefined);

        await expect(domain.assertReady()).resolves.toBeUndefined();
    });

    it('throws HealthNotReadyException when the database fails, keeping the cause', async () => {
        const cause = new Error('connect ECONNREFUSED');
        repo.ping.mockRejectedValue(cause);

        const error = await domain.assertReady().catch((e: unknown) => e);

        expect(error).toBeInstanceOf(HealthNotReadyException);
        expect((error as HealthNotReadyException).rawError).toBe(cause);
    });
});
