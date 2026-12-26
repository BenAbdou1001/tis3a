import {
    CALC_METHODS,
    HIGH_LAT_RULES,
    MADHABS,
    PRAYER_OFFSET_MAX,
    PRAYERS,
    THEMES,
    WEEKDAYS,
} from '@tis3a/contracts';
import { z } from 'zod';
import { isTimezone } from '@common/clock/utils/clock.util';

const round5 = (value: number): number => Math.round(value * 1e5) / 1e5;

/** The five location fields travel together: a partial location is refused. */
const LocationSchema = z
    .object({
        lat: z.number().min(-90).max(90).transform(round5),
        lng: z.number().min(-180).max(180).transform(round5),
        city: z.string().trim().min(1).max(120),
        countryCode: z
            .string()
            .trim()
            .regex(/^[A-Z]{2}$/),
        timezone: z
            .string()
            .trim()
            .max(64)
            .refine(isTimezone, 'Not an IANA time zone'),
    })
    .strict();

const WeekdaySchema = z
    .number()
    .refine(value => (WEEKDAYS as readonly number[]).includes(value));

/**
 * Validates the body of PUT /v1/me/settings. Every key is optional; unknown keys are refused.
 * @public
 */
export const UsersSettingsUpdateRequestSchema = z
    .object({
        location: LocationSchema.optional(),
        calcMethod: z.enum(CALC_METHODS).optional(),
        madhab: z.enum(MADHABS).optional(),
        highLatRule: z.enum(HIGH_LAT_RULES).optional(),
        prayerOffsets: z
            .record(
                z.enum(PRAYERS),
                z.number().int().min(-PRAYER_OFFSET_MAX).max(PRAYER_OFFSET_MAX),
            )
            .optional(),
        daysOff: z
            .array(WeekdaySchema)
            .max(6)
            .refine(days => new Set(days).size === days.length)
            .optional(),
        weekStartDow: WeekdaySchema.optional(),
        weeklyTargetMinutes: z
            .number()
            .int()
            .min(60)
            .max(4200)
            .multipleOf(30)
            .optional(),
        theme: z.enum(THEMES).optional(),
    })
    .strict();

/**
 * Body of PUT /v1/me/settings.
 * @public
 */
export type UsersSettingsUpdateRequestDto = z.infer<
    typeof UsersSettingsUpdateRequestSchema
>;
