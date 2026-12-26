import {
    CalculationMethod,
    Coordinates,
    HighLatitudeRule,
    Madhab,
    PrayerTimes,
} from 'adhan';
import type { CalculationParameters } from 'adhan';
import {
    CALC_METHODS,
    HIGH_LAT_RULES,
    MADHABS as CONTRACT_MADHABS,
    PRAYERS,
} from '@tis3a/contracts';
import type {
    CalcMethod,
    HighLatRule,
    Madhab as ContractMadhab,
} from '@tis3a/contracts';
import { localMinute } from '@common/clock/utils/clock.util';
import type { IPrayerMap } from '@common/prayer/interfaces/prayer.interface';

const METHODS: Record<CalcMethod, () => CalculationParameters> = {
    isna: () => CalculationMethod.NorthAmerica(),
    mwl: () => CalculationMethod.MuslimWorldLeague(),
    egyptian: () => CalculationMethod.Egyptian(),
    umm_al_qura: () => CalculationMethod.UmmAlQura(),
    karachi: () => CalculationMethod.Karachi(),
    dubai: () => CalculationMethod.Dubai(),
    kuwait: () => CalculationMethod.Kuwait(),
    qatar: () => CalculationMethod.Qatar(),
    singapore: () => CalculationMethod.Singapore(),
    turkey: () => CalculationMethod.Turkey(),
    tehran: () => CalculationMethod.Tehran(),
    moonsighting: () => CalculationMethod.MoonsightingCommittee(),
    algeria: () => {
        const params = CalculationMethod.Other();
        params.fajrAngle = 18;
        params.ishaAngle = 17;
        return params;
    },
};

const MADHABS: Record<
    ContractMadhab,
    typeof Madhab.Shafi | typeof Madhab.Hanafi
> = {
    shafi: Madhab.Shafi,
    hanafi: Madhab.Hanafi,
};

const ADHAN_HIGH_LAT_RULES: Record<
    HighLatRule,
    | typeof HighLatitudeRule.MiddleOfTheNight
    | typeof HighLatitudeRule.SeventhOfTheNight
    | typeof HighLatitudeRule.TwilightAngle
> = {
    middle_of_the_night: HighLatitudeRule.MiddleOfTheNight,
    seventh_of_the_night: HighLatitudeRule.SeventhOfTheNight,
    twilight_angle: HighLatitudeRule.TwilightAngle,
};

/** Whether the three stored values belong to the contract enums (callers may pass unchecked database or client values). */
export function isValidSettings(
    method: string,
    madhab: string,
    highLatRule: string,
): boolean {
    return (
        (CALC_METHODS as readonly string[]).includes(method) &&
        (CONTRACT_MADHABS as readonly string[]).includes(madhab) &&
        (HIGH_LAT_RULES as readonly string[]).includes(highLatRule)
    );
}

/** The adhan parameters of a stored calculation method, Asr method, high-latitude rule and the user's own minutes. */
export function calculationParameters(
    method: CalcMethod,
    madhab: ContractMadhab,
    highLatRule: HighLatRule,
    offsets?: IPrayerMap<number>,
): CalculationParameters {
    const params = METHODS[method]();
    params.madhab = MADHABS[madhab];
    params.highLatitudeRule = ADHAN_HIGH_LAT_RULES[highLatRule];
    Object.assign(params.adjustments, offsets);
    return params;
}

/**
 * The local calendar day `YYYY-MM-DD` as the `Date` adhan reads (its local year, month and day), or `null`
 * when the text is not a real date. Noon keeps the day stable in any process zone.
 */
export function calendarDay(date: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return null;
    }
    const [year, month, day] = date.split('-').map(Number);
    const value = new Date(year, month - 1, day, 12);
    return value.getFullYear() === year &&
        value.getMonth() === month - 1 &&
        value.getDate() === day
        ? value
        : null;
}

export function isValidCoordinates(lat: number, lng: number): boolean {
    return (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        Math.abs(lat) <= 90 &&
        Math.abs(lng) <= 180
    );
}

export function isValidTimezone(timezone: string): boolean {
    try {
        new Intl.DateTimeFormat('en-US', { timeZone: timezone });
        return true;
    } catch {
        return false;
    }
}

/** The five instants adhan computes for a day; any of them may be an invalid `Date` at extreme latitudes. */
export function calculateInstants(
    lat: number,
    lng: number,
    day: Date,
    params: CalculationParameters,
): IPrayerMap<Date> {
    const times = new PrayerTimes(new Coordinates(lat, lng), day, params);
    return {
        fajr: times.fajr,
        dhuhr: times.dhuhr,
        asr: times.asr,
        maghrib: times.maghrib,
        isha: times.isha,
    };
}

/**
 * Local minutes of the day of the five instants, or `null` when the day is not usable: an instant is invalid,
 * or the times are not strictly ascending inside one local day (Isha after midnight, Fajr the evening before).
 */
export function usableMinutes(
    instants: IPrayerMap<Date>,
    timezone: string,
): IPrayerMap<number> | null {
    if (PRAYERS.some(prayer => Number.isNaN(instants[prayer].getTime()))) {
        return null;
    }
    const minutes = {
        fajr: localMinute(instants.fajr, timezone),
        dhuhr: localMinute(instants.dhuhr, timezone),
        asr: localMinute(instants.asr, timezone),
        maghrib: localMinute(instants.maghrib, timezone),
        isha: localMinute(instants.isha, timezone),
    };
    const ascending = PRAYERS.every(
        (prayer, i) => i === 0 || minutes[PRAYERS[i - 1]] < minutes[prayer],
    );
    return ascending ? minutes : null;
}
