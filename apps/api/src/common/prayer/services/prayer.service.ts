import { Injectable } from '@nestjs/common';
import type { HighLatRule, Weekday } from '@tis3a/contracts';
import { PrayerDateInvalidException } from '@common/prayer/exceptions/prayer.date-invalid.exception';
import { PrayerCalculationFailedException } from '@common/prayer/exceptions/prayer.calculation-failed.exception';
import { PrayerLocationMissingException } from '@common/prayer/exceptions/prayer.location-missing.exception';
import type {
    IPrayerTimes,
    IPrayerTimesInput,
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
import { weekDates, weekStartOf } from '@common/prayer/utils/prayer.week.util';

const FALLBACK_RULE: HighLatRule = 'seventh_of_the_night';

/** Offline, deterministic prayer times (decision D-04). The only place that calls `adhan`. */
@Injectable()
export class PrayerService {
    /** First day of the week holding `date` (`weekStartDow`: 0 = Monday … 6 = Sunday). */
    weekStartOf(date: string, weekStartDow: Weekday): string {
        const start = weekStartOf(date, weekStartDow);
        if (!start) {
            throw new PrayerDateInvalidException();
        }
        return start;
    }

    /** The seven dates from `weekStart`. */
    weekDates(weekStart: string): string[] {
        const dates = weekDates(weekStart);
        if (!dates) {
            throw new PrayerDateInvalidException();
        }
        return dates;
    }

    /**
     * The five prayers of a local date, as UTC instants and local minutes of the day.
     * Applies the user's high-latitude rule; when it gives no usable day, falls back to `seventh_of_the_night`.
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

        const attempt = (rule: HighLatRule) => {
            const params = calculationParameters(
                input.method,
                input.madhab,
                rule,
            );
            const instants = calculateInstants(lat, lng, day, params);
            const minutes = usableMinutes(instants, timezone);
            return minutes && { instants, minutes };
        };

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
