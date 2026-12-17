import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import { AreasHttpService } from '@modules/areas/services/areas.http.service';
import { AreasUtil } from '@modules/areas/utils/areas.util';

describe('AreasHttpService', () => {
    const areasDomain = { getList: vi.fn() };
    const service = new AreasHttpService(
        areasDomain as unknown as AreasDomain,
        new AreasUtil(),
    );

    it('maps the areas to DTOs without owner, archive or timestamps', async () => {
        areasDomain.getList.mockResolvedValue([
            {
                id: 'a',
                userId: 'u',
                name: 'Work',
                swatch: 'violet',
                position: 0,
                archivedAt: null,
                createdAt: new Date(),
                updatedAt: new Date(),
                subCategories: [
                    { id: 's', areaId: 'a', userId: 'u', name: 'Email' },
                ],
            },
        ]);

        expect(await service.getList('u')).toEqual({
            data: [
                {
                    id: 'a',
                    name: 'Work',
                    swatch: 'violet',
                    position: 0,
                    subCategories: [{ id: 's', name: 'Email' }],
                },
            ],
        });
    });
});
