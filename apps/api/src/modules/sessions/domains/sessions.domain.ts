import { Injectable } from '@nestjs/common';
import type { OnApplicationBootstrap } from '@nestjs/common';
import type { Weekday } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import {
    localDate,
    localInstant,
    localMinute,
} from '@common/clock/utils/clock.util';
import type { IDatabaseTransactionClient } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { WorkerService } from '@common/worker/services/worker.service';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { DaysUtil } from '@modules/days/utils/days.util';
import {
    SessionsLogMaxDaysBack,
    SessionsPurgeIntervalSeconds,
    SessionsRestoreWindowMs,
} from '@modules/sessions/constants/sessions.constant';
import type { SessionsCreateRequestDto } from '@modules/sessions/dtos/request/sessions.create.request.dto';
import { SessionsInFutureException } from '@modules/sessions/exceptions/sessions.in-future.exception';
import { SessionsNotFoundException } from '@modules/sessions/exceptions/sessions.not-found.exception';
import { SessionsOutOfWindowException } from '@modules/sessions/exceptions/sessions.out-of-window.exception';
import { SessionsOverlapException } from '@modules/sessions/exceptions/sessions.overlap.exception';
import type {
    ISessions,
    ISessionsDetail,
} from '@modules/sessions/interfaces/sessions.interface';
import { SessionsRepository } from '@modules/sessions/repositories/sessions.repository';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';

const MinuteMs = 60_000;

@Injectable()
export class SessionsDomain implements OnApplicationBootstrap {
    constructor(
        private readonly sessionsRepository: SessionsRepository,
        private readonly sessionsUtil: SessionsUtil,
        private readonly areasDomain: AreasDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly daysDomain: DaysDomain,
        private readonly daysUtil: DaysUtil,
        private readonly usersDomain: UsersDomain,
        private readonly databaseService: DatabaseService,
        private readonly clockService: ClockService,
        private readonly prayerService: PrayerService,
        private readonly workerService: WorkerService,
    ) {}

    /** The area, sub-category and task must be the user's; the sub-category one of the area. */
    private async checkLinks(
        userId: string,
        { areaId, subCategoryId, taskId }: SessionsCreateRequestDto,
    ): Promise<void> {
        const areas = await this.areasDomain.getList(userId);
        const area = areas.find(candidate => candidate.id === areaId);
        const subCategoryOk =
            !subCategoryId ||
            area?.subCategories.some(sub => sub.id === subCategoryId);
        const taskOk =
            !taskId ||
            (await this.tasksDomain.getList(userId, { ids: [taskId] })).length >
                0;
        if (!area || !subCategoryOk || !taskOk) {
            throw new SessionsNotFoundException();
        }
    }

    /** Inside the user lock: refuses a session sharing a minute with another non-deleted one. */
    private async refuseOverlap(
        userId: string,
        startedAt: Date,
        minutes: number,
        timezone: string,
        tx: IDatabaseTransactionClient,
    ): Promise<void> {
        const other = await this.sessionsRepository.findOverlap(
            userId,
            startedAt,
            new Date(startedAt.getTime() + minutes * MinuteMs),
            tx,
        );
        if (other) {
            throw new SessionsOverlapException({
                session: {
                    id: other.id,
                    date: other.localDate,
                    startMinute: localMinute(other.startedAt, timezone),
                    minutes: other.minutes,
                },
            });
        }
    }

    /**
     * The names the list shows. `startMinute` reads the start in the user's current zone.
     * shortcut: an archived area (A6.5) reads `areaName: null`; read archived areas too once archiving exists.
     */
    private async details(
        userId: string,
        sessions: ISessions[],
        timezone: string,
    ): Promise<ISessionsDetail[]> {
        const taskIds = [
            ...new Set(sessions.flatMap(session => session.taskId ?? [])),
        ];
        const [areas, tasks] = await Promise.all([
            this.areasDomain.getList(userId),
            taskIds.length > 0
                ? this.tasksDomain.getList(userId, { ids: taskIds })
                : [],
        ]);

        return sessions.map(session => {
            const area = areas.find(
                candidate => candidate.id === session.areaId,
            );

            return {
                ...session,
                startMinute: localMinute(session.startedAt, timezone),
                areaName: area?.name ?? null,
                subCategoryName:
                    area?.subCategories.find(
                        sub => sub.id === session.subCategoryId,
                    )?.name ?? null,
                taskTitle:
                    tasks.find(task => task.id === session.taskId)?.title ??
                    null,
            };
        });
    }

    /** FR-06: tasks read their session counts without importing this module (it depends on tasks). FR-04: the purge. */
    onApplicationBootstrap(): void {
        this.tasksDomain.useSessionCounts((userId, taskIds) =>
            this.sessionsRepository.countByTask(userId, taskIds),
        );
        this.workerService.registerIntervalJob(
            'sessions.purge',
            SessionsPurgeIntervalSeconds,
            async () => {
                await this.purge();
            },
        );
    }

    /** FR-03: the user's non-deleted sessions from `from` to `to`, oldest first. */
    async getList(
        userId: string,
        from: string,
        to: string,
    ): Promise<ISessionsDetail[]> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const sessions = await this.sessionsRepository.findByDates(
            userId,
            from,
            to,
        );

        return this.details(userId, sessions, timezone);
    }

    /**
     * FR-02: a manual session on today or an earlier day of the current week (≤ 7 days back), ending by now, sharing no
     * minute with another session, filed under the block holding its start.
     */
    async create(
        userId: string,
        body: SessionsCreateRequestDto,
    ): Promise<ISessionsDetail> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);
        const now = this.clockService.now();
        const today = localDate(now, timezone);
        if (body.date > today) {
            throw new SessionsInFutureException();
        }
        const weekStart = this.prayerService.weekStartOf(
            today,
            settings.weekStartDow as Weekday,
        );
        // A week reaches 6 days back at most, so the D-11 limit is a guard should the week rule ever widen.
        if (
            body.date < weekStart ||
            this.daysUtil.countDays(body.date, today) - 1 >
                SessionsLogMaxDaysBack
        ) {
            throw new SessionsOutOfWindowException();
        }
        const startedAt = localInstant(body.date, body.startMinute, timezone);
        if (startedAt.getTime() + body.minutes * MinuteMs > now.getTime()) {
            throw new SessionsInFutureException();
        }
        await this.checkLinks(userId, body);
        const day = await this.daysDomain.dayFor(userId, body.date);

        const session = await this.databaseService.withTransaction(async tx => {
            await this.sessionsRepository.lockUser(userId, tx);
            await this.refuseOverlap(
                userId,
                startedAt,
                body.minutes,
                timezone,
                tx,
            );

            return this.sessionsRepository.create(
                userId,
                {
                    areaId: body.areaId,
                    subCategoryId: body.subCategoryId ?? null,
                    taskId: body.taskId ?? null,
                    startedAt,
                    minutes: body.minutes,
                    localDate: body.date,
                    block: this.sessionsUtil.blockAt(
                        day.blocks,
                        body.startMinute,
                    ),
                    source: 'manual',
                },
                tx,
            );
        });

        return (
            await this.details(userId, [session], timezone)
        )[0] as ISessionsDetail;
    }

    /** FR-04: soft delete; restorable for one day. */
    async delete(userId: string, id: string): Promise<void> {
        if (
            !(await this.sessionsRepository.softDelete(
                userId,
                id,
                this.clockService.now(),
            ))
        ) {
            throw new SessionsNotFoundException();
        }
    }

    /** FR-04: brings back, unchanged, a session deleted less than a day ago, unless another one took its time since. */
    async restore(userId: string, id: string): Promise<ISessionsDetail> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const since = new Date(
            this.clockService.now().getTime() - SessionsRestoreWindowMs,
        );
        const session = await this.databaseService.withTransaction(async tx => {
            await this.sessionsRepository.lockUser(userId, tx);
            const deleted = await this.sessionsRepository.findOneDeleted(
                userId,
                id,
                since,
                tx,
            );
            if (!deleted) {
                throw new SessionsNotFoundException();
            }
            await this.refuseOverlap(
                userId,
                deleted.startedAt,
                deleted.minutes,
                timezone,
                tx,
            );

            // The purge job does not take the user lock: the row can go between the read and the restore.
            const restored = await this.sessionsRepository.restore(
                userId,
                id,
                tx,
            );
            if (!restored) {
                throw new SessionsNotFoundException();
            }

            return restored;
        });

        return (
            await this.details(userId, [session], timezone)
        )[0] as ISessionsDetail;
    }

    /** FR-04, TR-05: removes sessions deleted more than a day ago; returns how many. */
    async purge(): Promise<number> {
        return this.sessionsRepository.purgeDeleted(
            new Date(
                this.clockService.now().getTime() - SessionsRestoreWindowMs,
            ),
        );
    }
}
