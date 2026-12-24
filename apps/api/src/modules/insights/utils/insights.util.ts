import { Injectable } from '@nestjs/common';
import { PRAYER_PERIODS, PRAYERS } from '@tis3a/contracts';
import type {
    InsightsAreaDto,
    InsightsBarDto,
    InsightsDayDto,
    InsightsDto,
    InsightsFocusDto,
    InsightsHabitDto,
    InsightsObservationDto,
    InsightsPeriodDto,
    PrayerPeriod,
    Weekday,
} from '@tis3a/contracts';
import { localDate } from '@common/clock/utils/clock.util';
import type {
    IPrayerWeek,
    IPrayerWeekCalendar,
} from '@common/prayer/interfaces/prayer.interface';
import { weekOf } from '@common/prayer/utils/prayer.week.util';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { IHabitsRecords } from '@modules/habits/interfaces/habits.interface';
import {
    InsightsAreaDayBarsMaxDays,
    InsightsAreaWeekBarsMaxDays,
    InsightsDailyBarsMaxDays,
    InsightsRangeMaxDays,
} from '@modules/insights/constants/insights.constant';
import type {
    IInsightsAreaFigures,
    IInsightsSession,
    IInsightsSource,
} from '@modules/insights/interfaces/insights.interface';

const DayMs = 86_400_000;
const DayMinutes = 1440;
const Percent = 100;
const ObservationsMax = 4;
const ObservationMinSessions = 3;
const PeriodSharePct = 40;
const PlanGapMinutes = 60;
const PlanGapPct = 30;
const HabitMinDays = 5;
const HabitSteadyPct = 85;
const HabitWeakPct = 60;
const HabitLateDays = 3;
const ChangeMinutes = 10;
const AreaTasksMax = 3;
const TopDaysMax = 4;

@Injectable()
export class InsightsUtil {
    private utc(date: string): number {
        const [year, month, day] = date.split('-').map(Number);

        return Date.UTC(year, month - 1, day);
    }

    private sum(list: { minutes: number }[]): number {
        return list.reduce((total, item) => total + item.minutes, 0);
    }

    private pct(part: number, whole: number): number {
        return Math.round((part / whole) * Percent);
    }

    /** 0 = Monday … 6 = Sunday. */
    private weekday(date: string): Weekday {
        return ((new Date(this.utc(date)).getUTCDay() + 6) % 7) as Weekday;
    }

    /** The key with the most minutes (the first of equals), `null` when none has any. */
    private top<Key>(entries: Iterable<readonly [Key, number]>): Key | null {
        let best: readonly [Key, number] | null = null;
        for (const entry of entries) {
            if (entry[1] > (best?.[1] ?? 0)) {
                best = entry;
            }
        }

        return best?.[0] ?? null;
    }

    /** Minutes summed per key, keys in first-seen order. */
    private totals<Key>(
        entries: Iterable<readonly [Key, number]>,
    ): Map<Key, number> {
        const totals = new Map<Key, number>();
        for (const [key, minutes] of entries) {
            totals.set(key, (totals.get(key) ?? 0) + minutes);
        }

        return totals;
    }

    /** A session's minutes in each of the six periods of its day, and the index of the one it started in. */
    private split(
        { startMinute, minutes }: IInsightsSession,
        day: IDay,
    ): { minutes: number[]; started: number } {
        const last = PRAYER_PERIODS.length - 1;
        const edges = [
            0,
            ...PRAYERS.map(prayer => day.times.minutes[prayer]),
            DayMinutes,
        ];
        const end = startMinute + minutes;

        return {
            minutes: PRAYER_PERIODS.map((_, i) =>
                Math.max(
                    0,
                    Math.min(end, i === last ? Infinity : edges[i + 1]) -
                        Math.max(startMinute, edges[i]),
                ),
            ),
            started: edges.findLastIndex(
                (edge, i) => i <= last && startMinute >= edge,
            ),
        };
    }

    /** Each session's minutes per prayer period, as entries to sum; a session without its day has none. */
    private perPeriod(
        sessions: IInsightsSession[],
        days: IDay[],
    ): { period: PrayerPeriod; session: IInsightsSession; minutes: number }[] {
        return sessions.flatMap(session => {
            const day = days.find(({ date }) => date === session.localDate);

            return day
                ? this.split(session, day).minutes.flatMap((minutes, i) =>
                      minutes > 0
                          ? [{ period: PRAYER_PERIODS[i], session, minutes }]
                          : [],
                  )
                : [];
        });
    }

    /** The user-weeks (the short week too) from the one holding `from` to the one holding `to`. */
    private weeksOf(
        from: string,
        to: string,
        calendar: IPrayerWeekCalendar,
    ): IPrayerWeek[] {
        const weeks: IPrayerWeek[] = [];
        // Dates come from the server's own calendar, so weekOf never sees an invalid one.
        for (
            let week = weekOf(from, calendar);
            week && week.start <= to;
            week = weekOf(this.addDays(week.end, 1), calendar)
        ) {
            weeks.push(week);
        }

        return weeks;
    }

    /** At most 4 dates, most minutes first, the newest of equal ones. */
    private longestDays(
        byDate: Map<string, number>,
    ): { date: string; minutes: number }[] {
        return [...byDate]
            .map(([date, minutes]) => ({ date, minutes }))
            .sort((a, b) => b.minutes - a.minutes || (a.date < b.date ? 1 : -1))
            .slice(0, TopDaysMax);
    }

    /** What an area's card and details show beside its plan. */
    private areaDetails(
        areaId: string,
        { sessions, previousSessions, days, tasks }: IInsightsSource,
        starts: string[],
    ): Omit<
        InsightsAreaDto,
        'areaId' | 'name' | 'swatch' | 'plannedMinutes' | 'loggedMinutes'
    > {
        const own = sessions.filter(session => session.areaId === areaId);
        const pieces = this.perPeriod(own, days);
        const byDate = this.totals(
            own.map(session => [session.localDate, session.minutes] as const),
        );
        const byTask = this.totals(
            own.map(session => [session.taskId, session.minutes] as const),
        );

        return {
            minutes: this.sum(own),
            previousMinutes: previousSessions
                ? this.sum(
                      previousSessions.filter(
                          session => session.areaId === areaId,
                      ),
                  )
                : null,
            bars: starts.map((start, i) => ({
                start,
                minutes: this.sum(
                    own.filter(
                        ({ localDate: date }) =>
                            date >= start &&
                            (i === starts.length - 1 || date < starts[i + 1]),
                    ),
                ),
            })),
            tasks: [...byTask]
                .flatMap(([taskId, minutes]) => {
                    const task = tasks.find(({ id }) => id === taskId);

                    return task
                        ? [
                              {
                                  taskId: task.id,
                                  title: task.title,
                                  done: task.doneAt !== null,
                                  minutes,
                              },
                          ]
                        : [];
                })
                .sort((a, b) => b.minutes - a.minutes)
                .slice(0, AreaTasksMax),
            days: this.longestDays(byDate).flatMap(({ date, minutes }) => {
                const period = this.top(
                    this.totals(
                        pieces
                            .filter(piece => piece.session.localDate === date)
                            .map(
                                piece => [piece.period, piece.minutes] as const,
                            ),
                    ),
                );

                return period ? [{ date, minutes, period }] : [];
            }),
            topPeriod: this.top(
                this.totals(
                    pieces.map(piece => [piece.period, piece.minutes] as const),
                ),
            ),
            topWeekday: this.top(
                this.totals(
                    own.map(
                        session =>
                            [
                                this.weekday(session.localDate),
                                session.minutes,
                            ] as const,
                    ),
                ),
            ),
        };
    }

    /** `date` moved by whole days (UTC arithmetic, no daylight-saving shift). */
    addDays(date: string, days: number): string {
        return new Date(this.utc(date) + days * DayMs)
            .toISOString()
            .slice(0, 10);
    }

    /** Days from `from` to `to`, both included. */
    countDays(from: string, to: string): number {
        return Math.round((this.utc(to) - this.utc(from)) / DayMs) + 1;
    }

    /** Every date from `from` to `to`, both included (empty when `to` is before `from`). */
    datesBetween(from: string, to: string): string[] {
        return Array.from(
            { length: Math.max(0, this.countDays(from, to)) },
            (_, i) => this.addDays(from, i),
        );
    }

    /** FR-02: a range runs forward and holds at most 366 days. */
    rangeTooLong(from: string, to: string): boolean {
        return this.countDays(from, to) > InsightsRangeMaxDays;
    }

    /**
     * The equivalent earlier period: same length, cut at the same distance as today cuts this one (this week Mon–Wed
     * against last week Mon–Wed). `null` when no day of the period has elapsed.
     */
    previousRange(
        from: string,
        to: string,
        today: string,
    ): { from: string; to: string } | null {
        const end = to < today ? to : today;
        if (end < from) {
            return null;
        }
        const length = this.countDays(from, to);

        return {
            from: this.addDays(from, -length),
            to: this.addDays(end, -length),
        };
    }

    /** Domain rule: focused minutes, sessions, active days (elapsed days with a session) and the rounded average. */
    focus(sessions: IInsightsSession[]): InsightsFocusDto {
        const minutes = this.sum(sessions);

        return {
            minutes,
            sessions: sessions.length,
            activeDays: new Set(sessions.map(session => session.localDate))
                .size,
            averageMinutes: sessions.length
                ? Math.round(minutes / sessions.length)
                : 0,
            longestMinutes: Math.max(
                0,
                ...sessions.map(session => session.minutes),
            ),
        };
    }

    /**
     * Domain rule: six periods bounded by each day's prayers. Minutes split across the periods a session overlaps
     * (minutes past midnight stay in the last one); the session counts in the period it started.
     */
    periods(sessions: IInsightsSession[], days: IDay[]): InsightsPeriodDto[] {
        const pieces = this.perPeriod(sessions, days);
        const starts = sessions.flatMap(session => {
            const day = days.find(({ date }) => date === session.localDate);

            return day
                ? [
                      {
                          period: PRAYER_PERIODS[
                              this.split(session, day).started
                          ],
                          minutes: session.minutes,
                      },
                  ]
                : [];
        });

        return PRAYER_PERIODS.map(period => {
            const own = pieces.filter(piece => piece.period === period);
            const started = starts.filter(start => start.period === period);

            return {
                period,
                minutes: this.sum(own),
                sessions: started.length,
                averageMinutes: started.length
                    ? Math.round(this.sum(started) / started.length)
                    : 0,
                topAreaId: this.top(
                    this.totals(
                        own.map(
                            piece =>
                                [piece.session.areaId, piece.minutes] as const,
                        ),
                    ),
                ),
                topWeekday: this.top(
                    this.totals(
                        own.map(
                            piece =>
                                [
                                    this.weekday(piece.session.localDate),
                                    piece.minutes,
                                ] as const,
                        ),
                    ),
                ),
            };
        });
    }

    /** Plan areas first (planned order), then every other area with a session; logged counts only days with a plan. */
    areas(
        planned: { areaId: string; minutes: number }[],
        planDates: string[],
        sessions: IInsightsSession[],
    ): IInsightsAreaFigures[] {
        const onPlan = sessions.filter(session =>
            planDates.includes(session.localDate),
        );
        const logged = (areaId: string): number =>
            this.sum(onPlan.filter(session => session.areaId === areaId));
        const others = [...new Set(sessions.map(s => s.areaId))].filter(
            areaId => !planned.some(entry => entry.areaId === areaId),
        );

        return [
            ...planned.map(({ areaId, minutes }) => ({
                areaId,
                plannedMinutes: minutes,
                loggedMinutes: logged(areaId),
            })),
            ...others.map(areaId => ({
                areaId,
                plannedMinutes: 0,
                loggedMinutes: logged(areaId),
            })),
        ];
    }

    /** One bar per day up to 31 days, else one per user-week (the short week too) from the week holding `from`. */
    bars(
        from: string,
        to: string,
        calendar: IPrayerWeekCalendar,
        sessions: IInsightsSession[],
    ): { barUnit: InsightsDto['barUnit']; bars: InsightsBarDto[] } {
        if (this.countDays(from, to) <= InsightsDailyBarsMaxDays) {
            return {
                barUnit: 'day',
                bars: this.datesBetween(from, to).map(date => ({
                    start: date,
                    minutes: this.sum(
                        sessions.filter(session => session.localDate === date),
                    ),
                })),
            };
        }

        return {
            barUnit: 'week',
            bars: this.weeksOf(from, to, calendar).map(({ start, end }) => {
                return {
                    start,
                    minutes: this.sum(
                        sessions.filter(
                            session =>
                                session.localDate >= start &&
                                session.localDate <= end,
                        ),
                    ),
                };
            }),
        };
    }

    /** `from`, or the start of the record (first planned week or first session) when it falls inside the period. */
    recordFrom({
        from,
        to,
        firstWeekStart,
        sessions,
    }: Pick<
        IInsightsSource,
        'from' | 'to' | 'firstWeekStart' | 'sessions'
    >): string {
        const first = [
            firstWeekStart,
            ...sessions.map(session => session.localDate),
        ]
            .filter(date => date !== null)
            .sort()[0];

        return first !== undefined && first > from && first <= to
            ? first
            : from;
    }

    /** Where the bars of the areas start: `from`, then each day, week or month after it. */
    areaBars(
        from: string,
        to: string,
        calendar: IPrayerWeekCalendar,
    ): { unit: InsightsDto['areaBarUnit']; starts: string[] } {
        const length = this.countDays(from, to);
        const dates = this.datesBetween(from, to);
        if (length <= InsightsAreaDayBarsMaxDays) {
            return { unit: 'day', starts: dates };
        }
        if (length <= InsightsAreaWeekBarsMaxDays) {
            return {
                unit: 'week',
                starts: this.weeksOf(from, to, calendar).map(({ start }) =>
                    start < from ? from : start,
                ),
            };
        }

        return {
            unit: 'month',
            starts: dates.filter(date => date === from || date.endsWith('-01')),
        };
    }

    /** The longest days with their work, note, finished tasks (on the user's local date) and habits. */
    days({
        sessions,
        days,
        notes,
        tasks,
        habits: { habits, checks },
        timezone,
    }: IInsightsSource): InsightsDayDto[] {
        return this.longestDays(
            this.totals(
                sessions.map(
                    session => [session.localDate, session.minutes] as const,
                ),
            ),
        ).map(({ date, minutes }) => {
            const day = days.find(candidate => candidate.date === date);
            const own = day
                ? sessions
                      .filter(session => session.localDate === date)
                      .sort((a, b) => a.startMinute - b.startMinute)
                      .map(session => ({
                          areaId: session.areaId,
                          period: PRAYER_PERIODS[
                              this.split(session, day).started
                          ],
                          minutes: session.minutes,
                      }))
                : [];
            const grouped = new Map<string, (typeof own)[number]>();
            for (const session of own) {
                const key = `${session.areaId} ${session.period}`;
                const minutesBefore = grouped.get(key)?.minutes ?? 0;
                grouped.set(key, {
                    ...session,
                    minutes: session.minutes + minutesBefore,
                });
            }

            return {
                date,
                minutes,
                sessions: [...grouped.values()],
                note:
                    notes.find(({ localDate: noted }) => noted === date)
                        ?.note ?? null,
                tasks: tasks
                    .filter(
                        ({ doneAt }) =>
                            doneAt !== null &&
                            localDate(doneAt, timezone) === date,
                    )
                    .map(({ title }) => title),
                habitIds: habits
                    .filter(({ id }) =>
                        checks.some(
                            check =>
                                check.habitId === id &&
                                check.localDate === date,
                        ),
                    )
                    .map(({ id }) => id),
            };
        });
    }

    /**
     * Domain rule: days on record run from the habit's creation (local date) to today, inside the period; today counts
     * only once it is done. Late check-offs count as done.
     */
    habits(
        { habits, checks }: IHabitsRecords,
        from: string,
        to: string,
        today: string,
        timezone: string,
    ): InsightsHabitDto[] {
        return habits.map(habit => {
            const created = localDate(habit.createdAt, timezone);
            const own = checks.filter(check => check.habitId === habit.id);
            const dates = this.datesBetween(
                created > from ? created : from,
                to < today ? to : today,
            );
            const done = own.filter(check => dates.includes(check.localDate));
            const daysOnRecord =
                dates.length -
                (dates.includes(today) &&
                !done.some(check => check.localDate === today)
                    ? 1
                    : 0);

            return {
                habitId: habit.id,
                daysOnRecord,
                done: done.length,
                late: done.filter(check => check.late).length,
                ratePct: daysOnRecord
                    ? this.pct(done.length, daysOnRecord)
                    : null,
            };
        });
    }

    /**
     * FR-04, FR-05: rule-based observations above their thresholds, at most 4, in priority order; none with fewer than
     * 3 sessions. Thresholds compare exact figures (cross-multiplied), never rounded ones.
     */
    observations(input: {
        focus: InsightsFocusDto;
        previous: InsightsFocusDto | null;
        periods: InsightsPeriodDto[];
        areas: IInsightsAreaFigures[];
        planned: { areaId: string }[];
        habits: InsightsHabitDto[];
    }): InsightsObservationDto[] {
        const { focus, previous, periods, areas, planned, habits } = input;
        if (focus.sessions < ObservationMinSessions || focus.minutes === 0) {
            return [];
        }
        const out: InsightsObservationDto[] = [];

        const top = periods.reduce((best, row) =>
            row.minutes > best.minutes ? row : best,
        );
        if (top.minutes * Percent >= PeriodSharePct * focus.minutes) {
            out.push({
                key: 'periodShare',
                params: {
                    period: top.period,
                    sharePct: this.pct(top.minutes, focus.minutes),
                    minutes: top.minutes,
                    totalMinutes: focus.minutes,
                    sessions: focus.sessions,
                },
            });
        }

        const gap = (area: IInsightsAreaFigures): number =>
            Math.abs(area.loggedMinutes - area.plannedMinutes);
        const widest = areas
            .filter(area => planned.some(entry => entry.areaId === area.areaId))
            .filter(
                area =>
                    gap(area) >= PlanGapMinutes &&
                    gap(area) * Percent >=
                        PlanGapPct *
                            Math.max(area.loggedMinutes, area.plannedMinutes),
            )
            .reduce<IInsightsAreaFigures | undefined>(
                (best, area) => (!best || gap(area) > gap(best) ? area : best),
                undefined,
            );
        if (widest) {
            out.push({
                key: 'planGap',
                params: {
                    areaId: widest.areaId,
                    plannedMinutes: widest.plannedMinutes,
                    loggedMinutes: widest.loggedMinutes,
                },
            });
        }

        // a.done / a.days compared with b.done / b.days without division
        const rate = (a: InsightsHabitDto, b: InsightsHabitDto): number =>
            a.done * b.daysOnRecord - b.done * a.daysOnRecord;
        const rated = habits.filter(h => h.daysOnRecord >= HabitMinDays);
        const steadiest = rated.reduce<InsightsHabitDto | undefined>(
            (best, h) =>
                !best ||
                rate(h, best) > 0 ||
                (rate(h, best) === 0 && h.daysOnRecord > best.daysOnRecord)
                    ? h
                    : best,
            undefined,
        );
        if (
            steadiest &&
            steadiest.done * Percent >= HabitSteadyPct * steadiest.daysOnRecord
        ) {
            out.push({
                key: 'habitSteady',
                params: {
                    habitId: steadiest.habitId,
                    done: steadiest.done,
                    daysOnRecord: steadiest.daysOnRecord,
                },
            });
        }
        const weakest = rated.reduce<InsightsHabitDto | undefined>(
            (worst, h) => (!worst || rate(h, worst) < 0 ? h : worst),
            undefined,
        );
        if (
            // Disjoint from habitSteady (< 60 % vs ≥ 85 %), so a lone habit can be weak.
            weakest &&
            weakest.done * Percent < HabitWeakPct * weakest.daysOnRecord
        ) {
            out.push({
                key: 'habitWeak',
                params: {
                    habitId: weakest.habitId,
                    missed: weakest.daysOnRecord - weakest.done,
                    daysOnRecord: weakest.daysOnRecord,
                },
            });
        }
        const latest = habits.reduce<InsightsHabitDto | undefined>(
            (most, h) => (!most || h.late > most.late ? h : most),
            undefined,
        );
        if (latest && latest.late >= HabitLateDays) {
            out.push({
                key: 'habitLate',
                params: {
                    habitId: latest.habitId,
                    late: latest.late,
                    done: latest.done,
                },
            });
        }

        if (previous && previous.sessions >= ObservationMinSessions) {
            const change = Math.round(
                focus.minutes / focus.sessions -
                    previous.minutes / previous.sessions,
            );
            if (Math.abs(change) >= ChangeMinutes) {
                out.push({
                    key: 'changeVsPrevious',
                    params: {
                        averageMinutes: focus.averageMinutes,
                        previousAverageMinutes: previous.averageMinutes,
                    },
                });
            }
        }

        return out.slice(0, ObservationsMax);
    }

    mapDto(source: IInsightsSource): InsightsDto {
        const { from, to, sessions } = source;
        const focus = this.focus(sessions);
        const previous = source.previousSessions
            ? this.focus(source.previousSessions)
            : null;
        const periods = this.periods(sessions, source.days);
        const figures = this.areas(
            source.plannedMinutes,
            source.planDates,
            sessions,
        );
        const recordFrom = this.recordFrom(source);
        const { unit, starts } = this.areaBars(
            recordFrom,
            to < source.today ? to : source.today,
            source.calendar,
        );
        // Areas are never deleted, only archived, so every id is found; a missing one is dropped, never nameless.
        const areas: InsightsAreaDto[] = figures.flatMap(row => {
            const area = source.areas.find(({ id }) => id === row.areaId);

            return area
                ? [
                      {
                          ...row,
                          name: area.name,
                          swatch: area.swatch,
                          ...this.areaDetails(row.areaId, source, starts),
                      },
                  ]
                : [];
        });
        const habits = this.habits(
            source.habits,
            from,
            to,
            source.today,
            source.timezone,
        );

        return {
            from,
            to,
            recordFrom,
            focus,
            previous,
            areas,
            periods,
            ...this.bars(from, to, source.calendar, sessions),
            areaBarUnit: unit,
            days: this.days(source),
            goals: source.goals.map(({ taskIds, ...goal }) => ({
                ...goal,
                tasks: source.tasks
                    .filter(
                        ({ id, doneAt }) =>
                            doneAt !== null && taskIds.includes(id),
                    )
                    .map(({ title }) => title),
            })),
            habits,
            observations: this.observations({
                focus,
                previous,
                periods,
                areas,
                planned: source.plannedMinutes,
                habits,
            }),
        };
    }
}
