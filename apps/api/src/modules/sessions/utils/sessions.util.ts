import { Injectable } from '@nestjs/common';
import type { Block } from '@tis3a/contracts';
import type { IPrayerBlock } from '@common/prayer/interfaces/prayer.interface';
import type { SessionsDto } from '@modules/sessions/dtos/sessions.dto';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';

@Injectable()
export class SessionsUtil {
    /**
     * TR-05: the block holding `minute`, or the last block starting before it (a start in a prayer gap). A start before
     * the day's first block files under that block.
     */
    blockAt(blocks: IPrayerBlock[], minute: number): Block {
        const existing = blocks.filter(block => block.exists);
        const block =
            existing.filter(b => b.startMinute <= minute).at(-1) ?? existing[0];

        return (block as IPrayerBlock).name;
    }

    mapDto(session: ISessionsDetail): SessionsDto {
        return {
            id: session.id,
            areaId: session.areaId,
            areaName: session.areaName,
            subCategoryId: session.subCategoryId,
            subCategoryName: session.subCategoryName,
            taskId: session.taskId,
            taskTitle: session.taskTitle,
            date: session.localDate,
            startMinute: session.startMinute,
            minutes: session.minutes,
            startedAt: session.startedAt.toISOString(),
            block: session.block,
            source: session.source,
        };
    }
}
