import { Injectable } from '@nestjs/common';
import type { HighLatRule } from '@tis3a/contracts';
import { PrayerDateInvalidException } from '@common/prayer/exceptions/prayer.date-invalid.exception';
import { PrayerCalculationFailedException } from '@common/prayer/exceptions/prayer.calculation-failed.exception';
import { PrayerLocationMissingException } from '@common/prayer/exceptions/prayer.location-missing.exception';
import type {
    IPrayerTimes,
    IPrayerTimesInput,
    IPrayerWeek,
    IPrayerWeekCalendar,
} from '@common/prayer/interfaces/prayer.interface';
import {
    calculateInstants,
    calculationParameters,
    calendarDay,
    isValidCoordinates,
    isValidSettings,
    isValidTimezone,
    usableMinutes,
} from '@common/prayer/utils/prayer.calculation.util';
import { shiftDate, weekOf } from '@common/prayer/utils/prayer.week.util';

const FALLBACK_RULE: HighLatRule = 'seventh_of_the_night';
const NO_OFFSETS = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };

/** Offline, deterministic prayer times (decision D-04). The only place that calls `adhan`. */
@Injectable()
export class PrayerService {
    /** The user-week holding `date` (A1.8 FR-04: 7 days, or fewer for the short week before a week-start change). */
    weekOf(date: string, calendar: IPrayerWeekCalendar): IPrayerWeek {
        const week = weekOf(date, calendar);
        if (!week) {
            throw new PrayerDateInvalidException();
        }
        return week;
    }

    /** The week after `week`, or before it with `step` -1. */
    adjacentWeek(
        week: IPrayerWeek,
        calendar: IPrayerWeekCalendar,
        step: 1 | -1,
    ): IPrayerWeek {
        const date = shiftDate(step === 1 ? week.end : week.start, step);
        if (!date) {
            throw new PrayerDateInvalidException();
        }
        return this.weekOf(date, calendar);
    }

    /**
     * The five prayers of a local date, as UTC instants and local minutes of the day.
     * Applies the user's high-latitude rule; when it gives no usable day, falls back to `seventh_of_the_night`.
     * The user's own minutes are left out of a day they would break (two prayers crossing, Isha past midnight).
     */
    times(input: IPrayerTimesInput): IPrayerTimes {
        const { lat, lng, date, timezone } = input;
        if (lat == null || lng == null) {
            throw new PrayerLocationMissingException();
        }
        const day = calendarDay(date);
        if (
            !day ||
            !isValidCoordinates(lat, lng) ||
            !isValidTimezone(timezone) ||
            !isValidSettings(input.method, input.madhab, input.highLatRule)
        ) {
            throw new PrayerCalculationFailedException();
        }

        const compute = (rule: HighLatRule, offsets = input.offsets) => {
            const params = calculationParameters(
                input.method,
                input.madhab,
                rule,
                offsets,
            );
            const instants = calculateInstants(lat, lng, day, params);
            const minutes = usableMinutes(instants, timezone);
            return minutes && { instants, minutes };
        };
        const attempt = (rule: HighLatRule) =>
            compute(rule) ?? (input.offsets ? compute(rule, NO_OFFSETS) : null);

        const primary = attempt(input.highLatRule);
        if (primary) {
            return { ...primary, adjusted: false };
        }
        const fallback =
            input.highLatRule === FALLBACK_RULE ? null : attempt(FALLBACK_RULE);
        if (fallback) {
            return { ...fallback, adjusted: true };
        }
        throw new PrayerCalculationFailedException();
    }
}
