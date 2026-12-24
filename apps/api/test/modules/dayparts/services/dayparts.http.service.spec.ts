import type { DaypartsDomain } from '@modules/dayparts/domains/dayparts.domain';
import { DaypartsHttpService } from '@modules/dayparts/services/dayparts.http.service';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';

describe('DaypartsHttpService', () => {
    const domain = { update: vi.fn(), delete: vi.fn() };
    const service = new DaypartsHttpService(
        domain as unknown as DaypartsDomain,
        new DaypartsUtil(),
    );

    it('answers the divided block', async () => {
        const parts = [{ areaId: 'a1', minutes: 60 }];
        domain.update.mockResolvedValue({
            block: 'after_fajr',
            startMinute: 431,
            parts,
        });

        expect(await service.update('u1', 'after_fajr', { parts })).toEqual({
            data: { block: 'after_fajr', start: '07:11', parts },
        });
        expect(domain.update).toHaveBeenCalledWith(
            'u1',
            'after_fajr',
            parts,
            undefined,
        );

        await service.update('u1', 'after_fajr', { date: '2026-12-18', parts });
        expect(domain.update).toHaveBeenLastCalledWith(
            'u1',
            'after_fajr',
            parts,
            '2026-12-18',
        );
    });

    it('deletes the division of the block', async () => {
        await service.delete('u1', 'after_fajr', '2026-12-18');

        expect(domain.delete).toHaveBeenCalledWith(
            'u1',
            'after_fajr',
            '2026-12-18',
        );
    });
});
