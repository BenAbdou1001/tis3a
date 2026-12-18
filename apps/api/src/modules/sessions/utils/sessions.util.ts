import { Injectable } from '@nestjs/common';
import type { Block, TimerTargetMinutes } from '@tis3a/contracts';
import type { IPrayerBlock } from '@common/prayer/interfaces/prayer.interface';
import type {
    SessionsDto,
    SessionsTimerDto,
    SessionsTimerStopDto,
} from '@modules/sessions/dtos/sessions.dto';
import type {
    ISessionsDetail,
    ISessionsTimer,
    ISessionsTimerStop,
} from '@modules/sessions/interfaces/sessions.interface';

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

    /**
     * TR-05 (A2.6): seconds = (pause or now) − start − paused seconds; client ticks never count. Every instant is cut
     * to its whole second before subtracting (as the resume does), so many pause cycles still err under 1 s in total.
     */
    elapsedSeconds(timer: ISessionsTimer, now: Date): number {
        const end = timer.pausedAt ?? now;

        return (
            Math.floor(end.getTime() / 1000) -
            Math.floor(timer.startedAt.getTime() / 1000) -
            timer.pausedSeconds
        );
    }

    /** The minutes a stopped timer saves: rounded, at most a day (the session check). */
    timerMinutes(seconds: number): number {
        return Math.min(1440, Math.round(seconds / 60));
    }

    mapTimerDto(timer: ISessionsTimer, now: Date): SessionsTimerDto {
        return {
            areaId: timer.areaId,
            subCategoryId: timer.subCategoryId,
            taskId: timer.taskId,
            block: timer.block,
            startedAt: timer.startedAt.toISOString(),
            targetMinutes: timer.targetMinutes as TimerTargetMinutes | null,
            pausedAt: timer.pausedAt?.toISOString() ?? null,
            pausedSeconds: timer.pausedSeconds,
            oneOff: timer.oneOff,
            serverNow: now.toISOString(),
        };
    }

    mapTimerStopDto(stop: ISessionsTimerStop): SessionsTimerStopDto {
        return stop.discarded
            ? stop
            : {
                  discarded: false,
                  session: this.mapDto(stop.session),
                  askFinishTask: stop.askFinishTask,
              };
    }
}
