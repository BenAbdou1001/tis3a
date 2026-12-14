import type { BlocksDomain } from '@modules/blocks/domains/blocks.domain';
import { BlocksHttpService } from '@modules/blocks/services/blocks.http.service';
import { BlocksUtil } from '@modules/blocks/utils/blocks.util';

describe('BlocksHttpService', () => {
    const blocksDomain = { getSettings: vi.fn(), saveSettings: vi.fn() };
    const service = new BlocksHttpService(
        blocksDomain as unknown as BlocksDomain,
        new BlocksUtil(),
    );
    const stored = [
        {
            userId: 'u1',
            block: 'after_isha',
            type: 'rest',
            updatedAt: new Date(),
        },
        {
            userId: 'u1',
            block: 'before_fajr',
            type: 'focus',
            updatedAt: new Date(),
        },
    ];
    const expected = [
        { block: 'before_fajr', type: 'focus' },
        { block: 'after_isha', type: 'rest' },
    ];

    it('maps stored rows to ordered { block, type } on read', async () => {
        blocksDomain.getSettings.mockResolvedValue(stored);

        expect(await service.getSettings('u1')).toEqual({ data: expected });
        expect(blocksDomain.getSettings).toHaveBeenCalledWith('u1');
    });

    it('passes the body blocks to the domain and maps the answer on save', async () => {
        blocksDomain.saveSettings.mockResolvedValue(stored);

        const result = await service.saveSettings('u1', {
            blocks: expected as never,
        });

        expect(result).toEqual({ data: expected });
        expect(blocksDomain.saveSettings).toHaveBeenCalledWith('u1', expected);
    });
});
