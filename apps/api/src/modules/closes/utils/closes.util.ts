import { createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PRAYERS } from '@tis3a/contracts';
import type {
    CloseDto,
    ClosePreviewDto,
    DayPrayerDto,
    HabitDto,
    Prayer,
    ShareDto,
    TaskDto,
} from '@tis3a/contracts';
import { safeEqual } from '@app/utils/app.request.util';
import {
    ClosesShareBackoffSeconds,
    ClosesShareStuckSeconds,
} from '@modules/closes/constants/closes.constant';
import type { IDay } from '@modules/days/interfaces/days.interface';
import type { IHabitsItem } from '@modules/habits/interfaces/habits.interface';
import type {
    ICloses,
    IClosesBest,
    IClosesPreview,
    IClosesShare,
    IClosesShareImageRow,
} from '@modules/closes/interfaces/closes.interface';
import type { ISessionsDetail } from '@modules/sessions/interfaces/sessions.interface';

const Uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

@Injectable()
export class ClosesUtil {
    private signature(id: string, expires: number, secret: string): string {
        return createHmac('sha256', secret)
            .update(`${id}.${expires}`)
            .digest('base64url');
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

    /** Prayers, habits and tasks come mapped by their utils (a util never imports another module's util). */
    mapPreviewDto(
        preview: IClosesPreview,
        mapped: {
            prayers: DayPrayerDto[];
            habits: HabitDto[];
            unfinishedTasks: TaskDto[];
            tomorrowTask: TaskDto | null;
        },
    ): ClosePreviewDto {
        const { tomorrow, close } = preview;

        return {
            date: preview.day.date,
            prayers: mapped.prayers,
            sessions: preview.sessions.map(
                ({ areaId, startMinute, minutes }) => ({
                    areaId,
                    startMinute,
                    minutes,
                }),
            ),
            sessionCount: preview.sessionCount,
            minutes: preview.minutes,
            habits: mapped.habits,
            unfinishedTasks: mapped.unfinishedTasks,
            tomorrow: tomorrow && { ...tomorrow, task: mapped.tomorrowTask },
            streak: preview.streak,
            close: close && this.mapDto(close),
        };
    }

    /** FR-02, NFR-11: `<imageId>.<expiry in epoch seconds>.<HMAC-SHA256 of both>`. */
    signToken(id: string, expiresAt: Date, secret: string): string {
        const expires = Math.floor(expiresAt.getTime() / 1000);

        return `${id}.${expires}.${this.signature(id, expires, secret)}`;
    }

    /** FR-03: the image id of a token signed with `secret` that has not expired at `now`, else `null`. */
    verifyToken(token: string, now: Date, secret: string): string | null {
        const [id, expires, signature, ...rest] = token.split('.');
        const seconds = Number(expires);
        if (
            rest.length > 0 ||
            !id ||
            !Uuid.test(id) ||
            !Number.isSafeInteger(seconds) ||
            seconds * 1000 <= now.getTime()
        ) {
            return null;
        }

        return safeEqual(signature, this.signature(id, seconds, secret))
            ? id
            : null;
    }

    /** FR-04: a pending image is tried again once its backoff has passed, at most `ClosesShareBackoffSeconds.length` times. */
    /** FR-04: a pending image out of tries whose last run never finished. */
    shareStuck(
        { status, attempts, createdAt }: IClosesShareImageRow,
        now: Date,
    ): boolean {
        const last = ClosesShareBackoffSeconds.at(-1) ?? 0;

        return (
            status === 'pending' &&
            attempts >= ClosesShareBackoffSeconds.length &&
            createdAt.getTime() + (last + ClosesShareStuckSeconds) * 1000 <=
                now.getTime()
        );
    }

    shareDue(
        { status, attempts, createdAt }: IClosesShareImageRow,
        now: Date,
    ): boolean {
        const delay = ClosesShareBackoffSeconds[attempts];

        return (
            status === 'pending' &&
            delay !== undefined &&
            createdAt.getTime() + delay * 1000 <= now.getTime()
        );
    }

    /**
     * The prayer after which the user focused most over these days (the earlier one of equals), with that time; Isha for
     * the night and without sessions.
     */
    bestPrayer(
        sessions: readonly Pick<
            ISessionsDetail,
            'localDate' | 'startMinute' | 'minutes'
        >[],
        days: readonly Pick<IDay, 'date' | 'times'>[],
    ): IClosesBest {
        const totals = { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
        for (const { localDate, startMinute, minutes } of sessions) {
            const times = days.find(day => day.date === localDate)?.times;
            totals[
                PRAYERS.findLast(
                    name => times && times.minutes[name] <= startMinute,
                ) ?? 'isha'
            ] += minutes;
        }
        const prayer = PRAYERS.reduce<Prayer>(
            (best, name) => (totals[name] > totals[best] ? name : best),
            sessions.length ? 'fajr' : 'isha',
        );

        return { prayer, minutes: totals[prayer] };
    }

    mapShareDto(share: IClosesShare): ShareDto {
        return share.status === 'ready'
            ? { ...share, expiresAt: share.expiresAt.toISOString() }
            : share;
    }
}
