import { PRAYER_PERIODS, SWATCHES } from '@tis3a/contracts';
import { z } from 'zod';

const FocusSchema = z.object({
    minutes: z.number().int(),
    sessions: z.number().int(),
    activeDays: z.number().int(),
    averageMinutes: z.number().int(),
});
const PeriodEnum = z.enum(PRAYER_PERIODS);

/**
 * Shapes the Insights page data on the wire (contracts `InsightsDto`).
 * @public
 */
export const InsightsSchema = z.object({
    from: z.iso.date(),
    to: z.iso.date(),
    focus: FocusSchema,
    previous: FocusSchema.nullable(),
    areas: z.array(
        z.object({
            areaId: z.uuid(),
            name: z.string(),
            swatch: z.enum(SWATCHES),
            plannedMinutes: z.number().int(),
            loggedMinutes: z.number().int(),
        }),
    ),
    periods: z.array(
        z.object({
            period: PeriodEnum,
            minutes: z.number().int(),
            sessions: z.number().int(),
            averageMinutes: z.number().int(),
        }),
    ),
    barUnit: z.enum(['day', 'week']),
    bars: z.array(z.object({ start: z.iso.date(), minutes: z.number().int() })),
    habits: z.array(
        z.object({
            habitId: z.uuid(),
            daysOnRecord: z.number().int(),
            done: z.number().int(),
            late: z.number().int(),
            ratePct: z.number().int().nullable(),
        }),
    ),
    observations: z.array(
        z.discriminatedUnion('key', [
            z.object({
                key: z.literal('periodShare'),
                params: z.object({
                    period: PeriodEnum,
                    sharePct: z.number().int(),
                    minutes: z.number().int(),
                    totalMinutes: z.number().int(),
                    sessions: z.number().int(),
                }),
            }),
            z.object({
                key: z.literal('planGap'),
                params: z.object({
                    areaId: z.uuid(),
                    plannedMinutes: z.number().int(),
                    loggedMinutes: z.number().int(),
                }),
            }),
            z.object({
                key: z.literal('habitSteady'),
                params: z.object({
                    habitId: z.uuid(),
                    done: z.number().int(),
                    daysOnRecord: z.number().int(),
                }),
            }),
            z.object({
                key: z.literal('habitWeak'),
                params: z.object({
                    habitId: z.uuid(),
                    missed: z.number().int(),
                    daysOnRecord: z.number().int(),
                }),
            }),
            z.object({
                key: z.literal('habitLate'),
                params: z.object({
                    habitId: z.uuid(),
                    late: z.number().int(),
                    done: z.number().int(),
                }),
            }),
            z.object({
                key: z.literal('changeVsPrevious'),
                params: z.object({
                    averageMinutes: z.number().int(),
                    previousAverageMinutes: z.number().int(),
                }),
            }),
        ]),
    ),
});

/**
 * The Insights page data as it appears on the wire.
 * @public
 */
export type InsightsDto = z.infer<typeof InsightsSchema>;
