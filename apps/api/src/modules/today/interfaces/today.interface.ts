import type { Block, ScheduleMode } from '@tis3a/contracts';
import type {
    IPrayerNow,
    IPrayerWeekCalendar,
} from '@common/prayer/interfaces/prayer.interface';
import type {
    IHabitsItem,
    IHabitsRecords,
} from '@modules/habits/interfaces/habits.interface';
import type { IDayparts } from '@modules/dayparts/interfaces/dayparts.interface';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type {
    IPlansPoints,
    IPlansSlot,
    IPlansWeek,
} from '@modules/plans/interfaces/plans.interface';
import type {
    ISessionsDetail,
    ISessionsTimer,
} from '@modules/sessions/interfaces/sessions.interface';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';

/** Minutes per area id. */
export type ITodayMinutes = ReadonlyMap<string, number>;

/** What a recommendation reads of the plan for today. */
export interface ITodaySchedule {
    mode: ScheduleMode;
    /** The area of each focus block (arrange; empty in own). */
    owners: ReadonlyMap<Block, IPlansSlot>;
    /** Own mode: each area's planned minutes this week. */
    plannedMinutes: { areaId: string; minutes: number }[];
}

/** The cached part of Today: everything but the clock. */
export interface ITodaySnapshot {
    timezone: string;
    calendar: IPrayerWeekCalendar;
    weeklyTargetMinutes: number;
    day: IDay;
    plan: IPlansWeek | null;
    schedule: ITodaySchedule | null;
    /** The blocks the user divided today. */
    divisions: IDayparts[];
    /** The points in force today, plan order. */
    points: IPlansPoints[];
    /** This week's sessions up to today, oldest first. */
    weekSessions: ISessionsDetail[];
    timer: ISessionsTimer | null;
    /** The user's open tasks. */
    openTasks: ITasksWithState[];
    /** Active habits and their checks; their status depends on the clock, so it is computed per request. */
    habitRecords: IHabitsRecords;
}

export type ITodayRecommendation =
    | {
          mode: 'arrange';
          areaId: string;
          task: ITasksWithState | null;
          reason: { areaId: string; points: number };
      }
    | {
          mode: 'own';
          areas: { areaId: string; points: number; minutesLeft: number }[];
      };

/** Today at one instant. */
export interface IToday extends ITodaySnapshot {
    at: Date;
    now: IPrayerNow;
    /** Today's sessions, oldest first. */
    sessionsToday: ISessionsDetail[];
    recommendation: ITodayRecommendation | null;
    habits: IHabitsItem[];
    /** FR-05, TR-07: the undone habit whose window holds now, the one ending first. */
    nowHabit: IHabitsItem | null;
}
