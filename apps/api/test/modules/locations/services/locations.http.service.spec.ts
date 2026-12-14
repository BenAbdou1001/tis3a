import type { LocationsDomain } from '@modules/locations/domains/locations.domain';
import { LocationsHttpService } from '@modules/locations/services/locations.http.service';
import { LocationsUtil } from '@modules/locations/utils/locations.util';

describe('LocationsHttpService', () => {
    const domain = { search: vi.fn(), reverse: vi.fn(), preview: vi.fn() };
    const service = new LocationsHttpService(
        domain as unknown as LocationsDomain,
        new LocationsUtil(),
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it('searches in the language of Accept-Language', async () => {
        domain.search.mockResolvedValue([]);

        expect(await service.search({ q: 'oran' }, 'fr-FR,fr;q=0.8')).toEqual({
            data: [],
        });
        expect(domain.search).toHaveBeenCalledWith('oran', 'fr');
    });

    it('reverses with the default language when the header is absent', async () => {
        domain.reverse.mockResolvedValue({ city: 'Oran' });

        expect(
            await service.reverse({ lat: 35.7, lng: -0.6 }, undefined),
        ).toEqual({ data: { city: 'Oran' } });
        expect(domain.reverse).toHaveBeenCalledWith(35.7, -0.6, 'ar');
    });

    it('adds the method label to the preview', () => {
        const times = {
            fajr: '03:59',
            dhuhr: '12:50',
            asr: '16:41',
            maghrib: '20:10',
            isha: '21:40',
        };
        domain.preview.mockReturnValue({ method: 'mwl', times });

        expect(
            service.preview({
                lat: 1,
                lng: 2,
                timezone: 'Africa/Algiers',
                method: 'mwl',
            }),
        ).toEqual({
            data: { method: 'mwl', methodLabel: 'Muslim World League', times },
        });
    });
});
