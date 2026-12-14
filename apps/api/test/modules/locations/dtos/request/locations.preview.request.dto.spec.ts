import { LocationsCoordinatesRequestSchema } from '@modules/locations/dtos/request/locations.coordinates.request.dto';
import { LocationsPreviewRequestSchema } from '@modules/locations/dtos/request/locations.preview.request.dto';
import { LocationsSearchRequestSchema } from '@modules/locations/dtos/request/locations.search.request.dto';

/** A refused query becomes `request.validation` (422) through the request pipe. */
describe('locations request schemas', () => {
    it.each([{}, { q: 'a' }, { q: ' a ' }, { q: 'x'.repeat(101) }])(
        'refuses the search query %j',
        query => {
            expect(LocationsSearchRequestSchema.safeParse(query).success).toBe(
                false,
            );
        },
    );

    it('accepts and trims a search query', () => {
        expect(LocationsSearchRequestSchema.parse({ q: ' Oran ' })).toEqual({
            q: 'Oran',
        });
    });

    it.each([
        { lat: '', lng: '3' },
        { lat: '91', lng: '3' },
        { lat: '36', lng: '-181' },
        { lat: 'abc', lng: '3' },
        { lat: '36' },
    ])('refuses the coordinates %j', query => {
        expect(LocationsCoordinatesRequestSchema.safeParse(query).success).toBe(
            false,
        );
    });

    it('parses coordinates as numbers', () => {
        expect(
            LocationsCoordinatesRequestSchema.parse({
                lat: '36.7538',
                lng: '-0.6',
            }),
        ).toEqual({ lat: 36.7538, lng: -0.6 });
    });

    it.each([
        { lat: '36', lng: '3', timezone: 'Mars/Olympus' },
        { lat: '36', lng: '3' },
        { lat: '36', lng: '3', timezone: 'Africa/Algiers', method: 'nope' },
    ])('refuses the preview query %j', query => {
        expect(LocationsPreviewRequestSchema.safeParse(query).success).toBe(
            false,
        );
    });

    it('defaults the preview method to ISNA', () => {
        expect(
            LocationsPreviewRequestSchema.parse({
                lat: '36.7538',
                lng: '3.0588',
                timezone: 'Africa/Algiers',
            }).method,
        ).toBe('isna');
    });
});
