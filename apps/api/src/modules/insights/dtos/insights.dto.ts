import { PRAYER_PERIODS, SWATCHES, VERDICTS } from '@tis3a/contracts';
import { z } from 'zod';

const FocusSchema = z.object({
    minutes: z.number().int(),
    sessions: z.number().int(),
    activeDays: z.number().int(),
    averageMinutes: z.number().int(),
    longestMinutes: z.number().int(),
});
const PeriodEnum = z.enum(PRAYER_PERIODS);
const WeekdaySchema = z.union([
    z.literal(0),
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
]);
const BarsSchema = z.array(
    z.object({ start: z.iso.date(), minutes: z.number().int() }),
);

/**
 * Shapes the Insights page data on the wire (contracts `InsightsDto`).
 * @public
 */
export const InsightsSchema = z.object({
    from: z.iso.date(),
    to: z.iso.date(),
    recordFrom: z.iso.date(),
    focus: FocusSchema,
    previous: FocusSchema.nullable(),
    areas: z.array(
        z.object({
            areaId: z.uuid(),
            name: z.string(),
            swatch: z.enum(SWATCHES),
            plannedMinutes: z.number().int(),
            loggedMinutes: z.number().int(),
            minutes: z.number().int(),
            previousMinutes: z.number().int().nullable(),
            bars: BarsSchema,
            tasks: z.array(
                z.object({
                    taskId: z.uuid(),
                    title: z.string(),
                    done: z.boolean(),
                    minutes: z.number().int(),
                }),
            ),
            days: z.array(
                z.object({
                    date: z.iso.date(),
                    minutes: z.number().int(),
                    period: PeriodEnum,
                }),
            ),
            topPeriod: PeriodEnum.nullable(),
            topWeekday: WeekdaySchema.nullable(),
        }),
    ),
    periods: z.array(
        z.object({
            period: PeriodEnum,
            minutes: z.number().int(),
            sessions: z.number().int(),
            averageMinutes: z.number().int(),
            topAreaId: z.uuid().nullable(),
            topWeekday: WeekdaySchema.nullable(),
        }),
    ),
    barUnit: z.enum(['day', 'week']),
    bars: BarsSchema,
    areaBarUnit: z.enum(['day', 'week', 'month']),
    days: z.array(
        z.object({
            date: z.iso.date(),
            minutes: z.number().int(),
            sessions: z.array(
                z.object({
                    areaId: z.uuid(),
                    period: PeriodEnum,
                    minutes: z.number().int(),
                }),
            ),
            note: z.string().nullable(),
            tasks: z.array(z.string()),
            habitIds: z.array(z.uuid()),
        }),
    ),
    goals: z.array(
        z.object({
            weekStart: z.iso.date(),
            goalText: z.string(),
            verdict: z.enum(VERDICTS),
            tasks: z.array(z.string()),
        }),
    ),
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
