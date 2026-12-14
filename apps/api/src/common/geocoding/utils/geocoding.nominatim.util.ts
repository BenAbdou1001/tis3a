import tzLookup from '@photostructure/tz-lookup';
import type { IGeocodingPlace } from '@common/geocoding/interfaces/geocoding.interface';

interface INominatimAddress {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    hamlet?: string;
    county?: string;
    country?: string;
    country_code?: string;
}

interface INominatimItem {
    lat?: string;
    lon?: string;
    name?: string;
    display_name?: string;
    address?: INominatimAddress;
}

/** The IANA zone of coordinates, or `null` when they are out of range. */
export function timezoneOf(lat: number, lng: number): string | null {
    try {
        return tzLookup(lat, lng);
    } catch {
        return null;
    }
}

/** One Nominatim `jsonv2` item as a place; `null` when it lacks coordinates, a country or a zone. */
export function toPlace(item: unknown): IGeocodingPlace | null {
    if (typeof item !== 'object' || item === null) {
        return null;
    }
    const { lat, lon, name, display_name, address } = item as INominatimItem;
    const latitude = Number(lat);
    const longitude = Number(lon);
    const city =
        address?.city ??
        address?.town ??
        address?.village ??
        address?.municipality ??
        address?.hamlet ??
        address?.county ??
        name;
    const timezone = timezoneOf(latitude, longitude);
    if (
        !lat ||
        !lon ||
        !city ||
        !display_name ||
        !address?.country ||
        !address.country_code ||
        !timezone
    ) {
        return null;
    }

    return {
        displayName: display_name,
        city,
        country: address.country,
        countryCode: address.country_code.toUpperCase(),
        lat: latitude,
        lng: longitude,
        timezone,
    };
}
