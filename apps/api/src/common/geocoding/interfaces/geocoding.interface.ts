/** A city candidate (contracts `LocationPlaceDto`). */
export interface IGeocodingPlace {
    displayName: string;
    city: string;
    country: string;
    /** ISO 3166-1 alpha-2, upper case. */
    countryCode: string;
    lat: number;
    lng: number;
    /** IANA zone of the coordinates. */
    timezone: string;
}
