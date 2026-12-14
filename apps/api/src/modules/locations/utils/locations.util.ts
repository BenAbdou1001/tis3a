import { Injectable } from '@nestjs/common';
import { PRAYERS } from '@tis3a/contracts';
import type { CalcMethod, Prayer } from '@tis3a/contracts';

/** A cache entry older than this is refreshed on use. */
const CacheFreshMs = 30 * 24 * 60 * 60 * 1000;
const DefaultLocale = 'ar';
/** Languages asked of Nominatim; anything else falls back to Arabic, so headers cannot multiply cache rows. */
const Locales = new Set(['ar', 'fr', 'en']);

const MethodLabels: Record<CalcMethod, string> = {
    isna: 'ISNA (North America)',
    mwl: 'Muslim World League',
    egyptian: 'Egyptian General Authority of Survey',
    umm_al_qura: 'Umm al-Qura (Makkah)',
    karachi: 'University of Islamic Sciences, Karachi',
    dubai: 'Dubai',
    kuwait: 'Kuwait',
    qatar: 'Qatar',
    singapore: 'Singapore',
    turkey: 'Diyanet (Turkey)',
    tehran: 'Institute of Geophysics, Tehran',
    moonsighting: 'Moonsighting Committee',
    algeria: 'Algeria (Ministry of Religious Affairs)',
};

@Injectable()
export class LocationsUtil {
    /** Cache key of a search: trimmed, lower case, single spaces. */
    searchKey(query: string): string {
        return query.trim().toLowerCase().replace(/\s+/g, ' ');
    }

    /** 3 decimals (about 100 m); `+ 0` turns `-0` into `0` so both spellings share a key. */
    roundCoordinate(value: number): number {
        return Number(value.toFixed(3)) + 0;
    }

    /** Cache key of coordinates, rounded to 3 decimals. */
    reverseKey(lat: number, lng: number): string {
        return `${this.roundCoordinate(lat)},${this.roundCoordinate(lng)}`;
    }

    /** The primary language of an `Accept-Language` header (`ar`, `fr`, `en`); `ar` otherwise. */
    localeOf(header: string | undefined): string {
        const first = header
            ?.split(',')[0]
            ?.split(';')[0]
            ?.trim()
            .toLowerCase();
        const language = first?.split('-')[0];

        return language && Locales.has(language) ? language : DefaultLocale;
    }

    isFresh(createdAt: Date, now: Date): boolean {
        return now.getTime() - createdAt.getTime() < CacheFreshMs;
    }

    methodLabel(method: CalcMethod): string {
        return MethodLabels[method];
    }

    /** Minutes since midnight as `HH:MM`. */
    formatMinutes(minutes: number): string {
        const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
        const mm = String(minutes % 60).padStart(2, '0');

        return `${hh}:${mm}`;
    }

    formatTimes(minutes: Record<Prayer, number>): Record<Prayer, string> {
        return Object.fromEntries(
            PRAYERS.map(prayer => [
                prayer,
                this.formatMinutes(minutes[prayer]),
            ]),
        ) as Record<Prayer, string>;
    }
}
