import { Injectable } from '@nestjs/common';
import type { DayPartDto } from '@tis3a/contracts';
import { clock } from '@common/clock/utils/clock.util';
import type { DaypartsDto } from '@modules/dayparts/dtos/dayparts.dto';
import type { IDayparts } from '@modules/dayparts/interfaces/dayparts.interface';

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
}
