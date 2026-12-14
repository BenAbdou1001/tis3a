import {
    timezoneOf,
    toPlace,
} from '@common/geocoding/utils/geocoding.nominatim.util';

const item = {
    lat: '35.6971',
    lon: '-0.6308',
    name: 'Oran',
    display_name: 'Oran, Algeria',
    address: { town: 'Oran', country: 'Algeria', country_code: 'dz' },
};

describe('geocoding.nominatim.util', () => {
    it('finds the zone of coordinates and refuses out-of-range ones', () => {
        expect(timezoneOf(36.7538, 3.0588)).toBe('Africa/Algiers');
        expect(timezoneOf(91, 0)).toBeNull();
    });

    it('maps an item, taking the first available settlement name', () => {
        expect(toPlace(item)).toEqual({
            displayName: 'Oran, Algeria',
            city: 'Oran',
            country: 'Algeria',
            countryCode: 'DZ',
            lat: 35.6971,
            lng: -0.6308,
            timezone: 'Africa/Algiers',
        });
        expect(
            toPlace({ ...item, address: { ...item.address, town: undefined } })
                ?.city,
        ).toBe('Oran');
    });

    it.each([
        ['not an object', 'x'],
        ['null', null],
        ['no coordinates', { ...item, lat: undefined }],
        ['no country', { ...item, address: { town: 'Oran' } }],
        ['out-of-range coordinates', { ...item, lat: '99' }],
    ])('drops an item with %s', (_name, value) => {
        expect(toPlace(value)).toBeNull();
    });
});
