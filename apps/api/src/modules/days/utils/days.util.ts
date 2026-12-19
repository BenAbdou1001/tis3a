import { Injectable } from '@nestjs/common';
import { PRAYERS } from '@tis3a/contracts';
import type { DayDto } from '@tis3a/contracts';
import { clock } from '@common/clock/utils/clock.util';
import type { IDay } from '@modules/days/interfaces/days.interface';

const DayMs = 86_400_000;

@Injectable()
export class DaysUtil {
    /** UTC midnight of a `YYYY-MM-DD` the edge already validated, free of daylight-saving shifts. */
    private utc(date: string): number {
        const [year, month, day] = date.split('-').map(Number);

        return Date.UTC(year, month - 1, day);
    }

    /** Days from `from` to `to`, both included. */
    countDays(from: string, to: string): number {
        return Math.round((this.utc(to) - this.utc(from)) / DayMs) + 1;
    }

    /** Every date from `from` to `to`, both included. */
    datesBetween(from: string, to: string): string[] {
        const start = this.utc(from);

        return Array.from({ length: this.countDays(from, to) }, (_, i) =>
            new Date(start + i * DayMs).toISOString().slice(0, 10),
        );
    }

    mapDto({ date, timezone, times, blocks }: IDay): DayDto {
        return {
            date,
            timezone,
            prayers: PRAYERS.map(name => ({
                name,
                time: clock(times.minutes[name]),
                at: times.instants[name].toISOString(),
            })),
            blocks: blocks.map(block => ({
                name: block.name,
                start: clock(block.startMinute),
                end: clock(block.endMinute),
                durationMinutes: block.durationMinutes,
                type: block.type,
                exists: block.exists,
            })),
            adjusted: times.adjusted,
        };
    }
}
