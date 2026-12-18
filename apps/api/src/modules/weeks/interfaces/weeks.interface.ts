import type { IDay } from '@modules/days/interfaces/days.interface';
import type { IPlansDetail } from '@modules/plans/interfaces/plans.interface';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';

/** A week as the Week page reads it. */
export interface IWeeks {
    weekStart: string;
    /** The user's local today. */
    today: string;
    isCurrent: boolean;
    isPast: boolean;
    weeklyTargetMinutes: number;
    plan: IPlansDetail | null;
    /** Each plan area's planned minutes for the week, plan order; empty without a plan. */
    plannedMinutes: { areaId: string; minutes: number }[];
    /** The week's sessions, oldest first. */
    sessions: ISessionsDetail[];
    /** Seven days from `weekStart`. */
    days: IDay[];
    /** Open tasks and tasks done during the week, oldest first. */
    tasks: ITasksWithState[];
}
