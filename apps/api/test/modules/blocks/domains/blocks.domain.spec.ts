import { BLOCKS } from '@tis3a/contracts';
import { BlocksDomain } from '@modules/blocks/domains/blocks.domain';
import { BlocksInvalidLayoutException } from '@modules/blocks/exceptions/blocks.invalid-layout.exception';
import type { BlocksRepository } from '@modules/blocks/repositories/blocks.repository';
import { BlocksUtil } from '@modules/blocks/utils/blocks.util';

describe('BlocksDomain', () => {
    const repository = {
        findByUserId: vi.fn(),
        insertMissing: vi.fn(),
        upsertMany: vi.fn(),
    };
    const util = new BlocksUtil();
    const domain = new BlocksDomain(
        repository as unknown as BlocksRepository,
        util,
    );
    const layout = util.defaults();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('creates the defaults when the user has none, then reads them', async () => {
        repository.findByUserId
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce(layout);

        const result = await domain.getSettings('u1');

        expect(repository.insertMissing).toHaveBeenCalledWith('u1', layout);
        expect(result).toBe(layout);
    });

    it('does not write when the ten rows exist', async () => {
        repository.findByUserId.mockResolvedValue(layout);

        await domain.getSettings('u1');

        expect(repository.insertMissing).not.toHaveBeenCalled();
    });

    it('saves a full layout for the user', async () => {
        repository.findByUserId.mockResolvedValue(layout);

        await domain.saveSettings('u1', layout);

        expect(repository.upsertMany).toHaveBeenCalledWith('u1', layout);
    });

    it('refuses 9 entries', async () => {
        await expect(
            domain.saveSettings('u1', layout.slice(1)),
        ).rejects.toThrow(BlocksInvalidLayoutException);
        expect(repository.upsertMany).not.toHaveBeenCalled();
    });

    it('refuses a duplicate name even with ten entries', async () => {
        const duplicated = [
            ...layout.slice(1),
            { block: BLOCKS[1], type: 'focus' as const },
        ];

        await expect(domain.saveSettings('u1', duplicated)).rejects.toThrow(
            BlocksInvalidLayoutException,
        );
    });
});
