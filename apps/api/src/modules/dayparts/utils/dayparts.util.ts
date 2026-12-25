import { Injectable } from '@nestjs/common';
import type {
    Block,
    DayBlockDto,
    DayPartDto,
    TodayBlockDto,
} from '@tis3a/contracts';
import { clock } from '@common/clock/utils/clock.util';
import type { DaypartsDto } from '@modules/dayparts/dtos/dayparts.dto';
import type { IDayparts } from '@modules/dayparts/interfaces/dayparts.interface';
import type { IPlansSlot } from '@modules/plans/interfaces/plans.interface';

@Injectable()
export class DaypartsUtil {
    /** The parts that fit in `minutes`: the one passing the end is cut, those after it are dropped. */
    fit(parts: DayPartDto[], minutes: number): DayPartDto[] {
        let left = minutes;

        return parts.flatMap(({ areaId, minutes: asked }) => {
            const kept = Math.min(asked, left);
            left -= kept;

            return kept > 0 ? [{ areaId, minutes: kept }] : [];
        });
    }

    /** The area of the part holding `minute`; `null` in a rest part or in the open time after the last one. */
    areaAt(
        { startMinute, parts }: Pick<IDayparts, 'startMinute' | 'parts'>,
        minute: number,
    ): string | null {
        let end = startMinute;

        return (
            parts.find(part => (end += part.minutes) > minute)?.areaId ?? null
        );
    }

    mapDto({ block, startMinute, parts }: IDayparts): DaypartsDto {
        return { block, start: clock(startMinute), parts };
    }

    /** A day's blocks (mapped by the days util) with the session the plan places in each and how the user divided it. */
    mapBlocks(
        blocks: DayBlockDto[],
        owners: ReadonlyMap<Block, IPlansSlot> | undefined,
        divisions: Pick<IDayparts, 'block' | 'startMinute' | 'parts'>[],
    ): TodayBlockDto[] {
        return blocks.map(block => {
            const division = divisions.find(row => row.block === block.name);
            const slot = owners?.get(block.name);

            return {
                ...block,
                areaId: slot?.areaId ?? null,
                plannedMinutes: slot?.minutes ?? null,
                division: division
                    ? {
                          start: clock(division.startMinute),
                          parts: division.parts,
                      }
                    : null,
            };
        });
    }
}
