import { Injectable } from '@nestjs/common';
import { BLOCKS } from '@tis3a/contracts';
import type { Block, HabitMinutes, HabitStatus } from '@tis3a/contracts';
import { clock } from '@common/clock/utils/clock.util';
import type { IPrayerBlock } from '@common/prayer/interfaces/prayer.interface';
import type { HabitsDto } from '@modules/habits/dtos/habits.dto';
import type {
    IHabitCheck,
    IHabitWindow,
    IHabitsToday,
} from '@modules/habits/interfaces/habits.interface';

@Injectable()
export class HabitsUtil {
    /**
     * A habit's window on a day (domain-rules: Habits). In a `before_*` block it ends at the prayer, otherwise it starts
     * with the block; never longer than the block. A block that does not exist that day gives way to the nearest one that
     * does, first the neighbour across the same prayer gap (`before_isha` → `after_maghrib`), and keeps its own anchor.
     */
    habitWindow(
        block: Block,
        minutes: HabitMinutes,
        blocks: IPrayerBlock[],
    ): IHabitWindow {
        const index = BLOCKS.indexOf(block);
        const before = block.startsWith('before_');
        const toward = before ? -1 : 1;
        const order = [index];
        for (let step = 1; step < BLOCKS.length; step += 1) {
            order.push(index + toward * step, index - toward * step);
        }
        const host =
            order
                .map(i => blocks.find(({ name }) => name === BLOCKS[i]))
                .find(candidate => candidate?.exists) ??
            // shortcut: a day with no block at all cannot happen (after_isha always has room unless Isha is at midnight).
            blocks[index];
        const length = Math.min(minutes, host.durationMinutes);

        return {
            block: host.name,
            startMinute: before ? host.endMinute - length : host.startMinute,
            endMinute: before ? host.endMinute : host.startMinute + length,
            moved: host.name !== block,
        };
    }

    /** Today's status at a local minute; the window end is exclusive, so a check at that minute is late. */
    status(
        window: IHabitWindow,
        minute: number,
        check: IHabitCheck | undefined,
    ): HabitStatus {
        if (check) {
            return check.late ? 'late' : 'done';
        }
        if (minute < window.startMinute) {
            return 'upcoming';
        }

        return minute < window.endMinute ? 'now' : 'missed';
    }

    mapDto(habit: IHabitsToday): HabitsDto {
        return {
            id: habit.id,
            name: habit.name,
            swatch: habit.swatch,
            block: habit.block,
            minutes: habit.minutes,
            position: habit.position,
            window: {
                block: habit.window.block,
                start: clock(habit.window.startMinute),
                end: clock(habit.window.endMinute),
                moved: habit.window.moved,
            },
            status: habit.status,
        };
    }
}
