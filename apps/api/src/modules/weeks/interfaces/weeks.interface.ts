import type { Block, WeekRecapDto } from '@tis3a/contracts';
import type { IDayparts } from '@modules/dayparts/interfaces/dayparts.interface';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type {
    IPlansDetail,
    IPlansSlot,
} from '@modules/plans/interfaces/plans.interface';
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
    /** The area the plan gives each focus block, by date; empty without a plan or in own mode. */
    owners: ReadonlyMap<string, ReadonlyMap<Block, IPlansSlot>>;
    /** The blocks the user divided this week. */
    divisions: IDayparts[];
    /** Open tasks and tasks done during the week, oldest first. */
    tasks: ITasksWithState[];
}

/** A planned week as the wrap-up reads it: with the lines of its closed days, its best time and its most kept habit. */
export type IWeeksRecap = IWeeks &
    Pick<WeekRecapDto, 'best' | 'habit'> & {
        plan: IPlansDetail;
        notes: ReadonlyMap<string, string | null>;
    };
