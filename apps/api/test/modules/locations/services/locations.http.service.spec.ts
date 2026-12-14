import type { LocationsDomain } from '@modules/locations/domains/locations.domain';
import { LocationsHttpService } from '@modules/locations/services/locations.http.service';
import { LocationsUtil } from '@modules/locations/utils/locations.util';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('LocationsHttpService', () => {
    const domain = { search: vi.fn(), reverse: vi.fn(), preview: vi.fn() };
    const users = { getOneById: vi.fn() };
    const service = new LocationsHttpService(
        domain as unknown as LocationsDomain,
        new LocationsUtil(),
        users as unknown as UsersDomain,
    );

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("searches in the user's saved language", async () => {
        users.getOneById.mockResolvedValue({ user: { locale: 'fr' } });
        domain.search.mockResolvedValue([]);

        expect(await service.search('u1', { q: 'oran' })).toEqual({
            data: [],
        });
        expect(users.getOneById).toHaveBeenCalledWith('u1');
        expect(domain.search).toHaveBeenCalledWith('oran', 'fr');
    });

    it('reverses in Arabic when the saved language is unsupported', async () => {
        users.getOneById.mockResolvedValue({ user: { locale: 'de' } });
        domain.reverse.mockResolvedValue({ city: 'Oran' });

        expect(await service.reverse('u1', { lat: 35.7, lng: -0.6 })).toEqual({
            data: { city: 'Oran' },
        });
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
