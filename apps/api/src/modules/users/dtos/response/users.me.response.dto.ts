import {
    CALC_METHODS,
    HIGH_LAT_RULES,
    MADHABS,
    PRAYERS,
    THEMES,
} from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Shapes the signed-in user on the wire (contracts `MeDto`).
 * @public
 */
export const UsersMeResponseSchema = z.object({
    id: z.uuid(),
    email: z.string(),
    emailVerified: z.boolean(),
    displayName: z.string(),
    avatarUrl: z.string().nullable(),
    locale: z.string(),
    onboarded: z.boolean(),
    hasPassword: z.boolean(),
    hasGoogle: z.boolean(),
    settings: z.object({
        lat: z.number().nullable(),
        lng: z.number().nullable(),
        city: z.string().nullable(),
        countryCode: z.string().nullable(),
        timezone: z.string().nullable(),
        calcMethod: z.enum(CALC_METHODS),
        madhab: z.enum(MADHABS),
        highLatRule: z.enum(HIGH_LAT_RULES),
        prayerOffsets: z.record(z.enum(PRAYERS), z.number().int()),
        daysOff: z.array(z.number().int().min(0).max(6)),
        weekStartDow: z.number().int().min(0).max(6),
        weekStartNext: z
            .object({ dow: z.number().int().min(0).max(6), from: z.iso.date() })
            .nullable(),
        weeklyTargetMinutes: z.number().int(),
        theme: z.enum(THEMES),
    }),
});

/**
 * The signed-in user as it appears on the wire.
 * @public
 */
export type UsersMeResponseDto = z.infer<typeof UsersMeResponseSchema>;
