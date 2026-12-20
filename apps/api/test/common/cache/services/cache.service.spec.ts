import { CacheService } from '@common/cache/services/cache.service';
import type { ClockService } from '@common/clock/services/clock.service';

describe('CacheService', () => {
    let now = 0;
    const service = new CacheService({
        now: () => new Date(now),
    } as unknown as ClockService);

    beforeEach(() => {
        now = 1_000_000;
        service.clearUser('u1');
        service.clearUser('u2');
    });

    it('returns a value until its TTL ends', () => {
        service.set('u1', 'today', { a: 1 }, 30, service.generation('u1'));
        now += 29_999;
        expect(service.get('u1', 'today')).toEqual({ a: 1 });
        now += 1;
        expect(service.get('u1', 'today')).toBeUndefined();
    });

    it('keeps users apart and clears only the given user', () => {
        service.set('u1', 'today', 'one', 30, service.generation('u1'));
        service.set('u2', 'today', 'two', 30, service.generation('u2'));

        service.clearUser('u1');

        expect(service.get('u1', 'today')).toBeUndefined();
        expect(service.get('u2', 'today')).toBe('two');
    });

    it('drops a value loaded before the user was cleared (a write raced the read)', () => {
        const generation = service.generation('u1');
        service.clearUser('u1');

        service.set('u1', 'today', 'stale', 30, generation);

        expect(service.get('u1', 'today')).toBeUndefined();
    });

    it('drops expired entries of other users at most once a minute', () => {
        service.set('u2', 'today', 'old', 1, service.generation('u2'));
        now += 60_000;
        service.set('u1', 'today', 'new', 30, service.generation('u1'));

        expect(
            (service as unknown as { users: Map<string, unknown> }).users.has(
                'u2',
            ),
        ).toBe(false);
    });
});

describe('CacheService read scope', () => {
    const service = new CacheService({
        now: () => new Date('2026-12-20T10:00:00.000Z'),
    } as unknown as ClockService);

    it('loads a key once inside a read scope, every time outside it', async () => {
        const load = vi.fn().mockResolvedValue('row');

        const inside = await service.readScope(() =>
            Promise.all([service.once('k', load), service.once('k', load)]),
        );
        expect(inside).toEqual(['row', 'row']);
        expect(load).toHaveBeenCalledTimes(1);

        await service.once('k', load);
        await service.once('k', load);
        expect(load).toHaveBeenCalledTimes(3);
    });

    it('starts each read scope empty', async () => {
        const load = vi.fn().mockResolvedValue('row');

        await service.readScope(() => service.once('k', load));
        await service.readScope(() => service.once('k', load));

        expect(load).toHaveBeenCalledTimes(2);
    });
});
