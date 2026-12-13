import {
    parseBearer,
    parseCookies,
    safeEqual,
} from '@app/utils/app.request.util';

describe('app.request.util', () => {
    it('parses cookies, decoding values and keeping the first duplicate', () => {
        expect(parseCookies('a=1; b=x%20y; a=2; bad; =z')).toEqual({
            a: '1',
            b: 'x y',
        });
        expect(parseCookies(undefined)).toEqual({});
    });

    it('reads a bearer token only in the Bearer form', () => {
        expect(parseBearer('Bearer abc')).toBe('abc');
        expect(parseBearer('bearer abc')).toBe('abc');
        expect(parseBearer('Basic abc')).toBeUndefined();
        expect(parseBearer(undefined)).toBeUndefined();
    });

    it('compares in constant time and never matches empty values', () => {
        expect(safeEqual('abc', 'abc')).toBe(true);
        expect(safeEqual('abc', 'abd')).toBe(false);
        expect(safeEqual('abc', 'ab')).toBe(false);
        expect(safeEqual('', '')).toBe(false);
        expect(safeEqual(undefined, 'a')).toBe(false);
    });
});
