import { Injectable } from '@nestjs/common';
import { CLOSE_CELLS } from '@tis3a/contracts';
import type {
    CloseDto,
    ClosePreviewDto,
    HabitDto,
    TaskDto,
} from '@tis3a/contracts';
import type { IHabitsItem } from '@modules/habits/interfaces/habits.interface';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';
import type {
    ICloses,
    IClosesPreview,
} from '@modules/closes/interfaces/closes.interface';

const CellMinutes = 30;

@Injectable()
export class ClosesUtil {
    /**
     * FR-02: the day's 30-minute cells from local midnight. A session fills `round(minutes / 30)` cells (at least one)
     * from the cell nearest its start; a cell already filled keeps its area.
     */
    cells(
        sessions: Pick<ISessionsDetail, 'areaId' | 'startMinute' | 'minutes'>[],
    ): (string | null)[] {
        const cells: (string | null)[] = Array.from(
            { length: CLOSE_CELLS },
            () => null,
        );
        for (const { areaId, startMinute, minutes } of sessions) {
            // From 23:45 the nearest cell would be past midnight.
            const start = Math.min(
                CLOSE_CELLS - 1,
                Math.round(startMinute / CellMinutes),
            );
            const count = Math.max(1, Math.round(minutes / CellMinutes));
            for (
                let cell = start;
                cell < Math.min(start + count, CLOSE_CELLS);
                cell++
            ) {
                cells[cell] ??= areaId;
            }
        }

        return cells;
    }

    /** The longest current streak and its habit; `null` when no habit has one. */
    longestStreak(habits: IHabitsItem[]): IClosesPreview['streak'] {
        const best = habits.reduce<IHabitsItem | null>(
            (top, habit) =>
                habit.streak.current > (top?.streak.current ?? 0) ? habit : top,
            null,
        );

        return best
            ? {
                  habitId: best.id,
                  habitName: best.name,
                  days: best.streak.current,
              }
            : null;
    }

    mapDto(close: ICloses): CloseDto {
        return {
            id: close.id,
            date: close.localDate,
            mode: close.mode,
            note: close.note,
            closedAt: close.closedAt.toISOString(),
            locksAt: close.locksAt.toISOString(),
        };
    }

    /** Habits and tasks come mapped by their utils (a util never imports another module's util). */
    mapPreviewDto(
        preview: IClosesPreview,
        mapped: {
            habits: HabitDto[];
            unfinishedTasks: TaskDto[];
            tomorrowTask: TaskDto | null;
        },
    ): ClosePreviewDto {
        const { tomorrow, close } = preview;

        return {
            date: preview.date,
            sessionCount: preview.sessionCount,
            minutes: preview.minutes,
            habits: mapped.habits,
            unfinishedTasks: mapped.unfinishedTasks,
            cells: preview.cells,
            tomorrow: tomorrow && { ...tomorrow, task: mapped.tomorrowTask },
            streak: preview.streak,
            close: close && this.mapDto(close),
        };
    }
}
