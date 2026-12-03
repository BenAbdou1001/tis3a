import type { DatabaseService } from '@common/database/services/database.service';
import { HealthRepository } from '@modules/health/repositories/health.repository';

describe('HealthRepository.ping', () => {
    const execute = vi.fn();
    const repository = new HealthRepository({
        client: { execute },
    } as unknown as DatabaseService);

    beforeEach(() => vi.resetAllMocks());
    afterEach(() => vi.useRealTimers());

    it('rejects with the database error', async () => {
        execute.mockRejectedValue(new Error('connect ECONNREFUSED'));

        await expect(repository.ping()).rejects.toThrow('ECONNREFUSED');
    });

    it('rejects when the query hangs past the 1 s timeout', async () => {
        vi.useFakeTimers();
        execute.mockReturnValue(new Promise(() => undefined));

        const result = expect(repository.ping()).rejects.toThrow('timed out');
        await vi.advanceTimersByTimeAsync(1000);
        await result;
    });
});
