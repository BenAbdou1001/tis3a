import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { OnApplicationBootstrap } from '@nestjs/common';
import { MIN_SESSION_SECONDS } from '@tis3a/contracts';
import type { TimerAction } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import {
    localDate,
    localInstant,
    localMinute,
} from '@common/clock/utils/clock.util';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { TokenService } from '@common/token/services/token.service';
import { WorkerService } from '@common/worker/services/worker.service';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { DaysUtil } from '@modules/days/utils/days.util';
import {
    SessionsActionTokenTtlSeconds,
    SessionsLogMaxDaysBack,
    SessionsPurgeIntervalSeconds,
    SessionsRestoreWindowMs,
    SessionsTimerRestoreWindowMs,
} from '@modules/sessions/constants/sessions.constant';
import type { SessionsCreateRequestDto } from '@modules/sessions/dtos/request/sessions.create.request.dto';
import type { SessionsTimerStartRequestDto } from '@modules/sessions/dtos/request/sessions.timer-start.request.dto';
import { SessionsActionTokenInvalidException } from '@modules/sessions/exceptions/sessions.action-token-invalid.exception';
import { SessionsInFutureException } from '@modules/sessions/exceptions/sessions.in-future.exception';
import { SessionsNoTimerException } from '@modules/sessions/exceptions/sessions.no-timer.exception';
import { SessionsNotFoundException } from '@modules/sessions/exceptions/sessions.not-found.exception';
import { SessionsOutOfWindowException } from '@modules/sessions/exceptions/sessions.out-of-window.exception';
import { SessionsOverlapException } from '@modules/sessions/exceptions/sessions.overlap.exception';
import { SessionsTimerRunningException } from '@modules/sessions/exceptions/sessions.timer-running.exception';
import type {
    ISessions,
    ISessionsDetail,
    ISessionsTimer,
    ISessionsTimerStop,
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
        private readonly tokenService: TokenService,
    ) {}

    /** The area, sub-category and task must be the user's; the sub-category one of the area. */
    private async checkLinks(
        userId: string,
        {
            areaId,
            subCategoryId,
            taskId,
        }: Pick<
            SessionsCreateRequestDto,
            'areaId' | 'subCategoryId' | 'taskId'
        >,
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
     * The names the list shows, archived areas included. `startMinute` reads the start in the user's current zone.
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
            this.areasDomain.getAll(userId),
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

    /** The timer a pause or resume changed, else the unchanged one; none at all is a 404. */
    private async requireTimer(
        userId: string,
        changed: ISessionsTimer | null,
    ): Promise<ISessionsTimer> {
        const timer =
            changed ?? (await this.sessionsRepository.findTimer(userId));
        if (!timer) {
            throw new SessionsNoTimerException();
        }

        return timer;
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
        const weekStart = this.prayerService.weekOf(today, settings).start;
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

    /** FR-01 (A2.6): the user's timer, or `null`. */
    async getTimer(userId: string): Promise<ISessionsTimer | null> {
        return this.sessionsRepository.findTimer(userId);
    }

    /** FR-02 (A2.6): starts a timer now, filed under the block holding now; refused while one runs. */
    async startTimer(
        userId: string,
        body: SessionsTimerStartRequestDto,
    ): Promise<ISessionsTimer> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        await this.checkLinks(userId, body);
        const now = this.clockService.now();
        const day = await this.daysDomain.dayFor(
            userId,
            localDate(now, timezone),
        );
        const timer = await this.sessionsRepository.startTimer(userId, {
            areaId: body.areaId,
            subCategoryId: body.subCategoryId ?? null,
            taskId: body.taskId ?? null,
            block: this.sessionsUtil.blockAt(
                day.blocks,
                localMinute(now, timezone),
            ),
            startedAt: now,
            targetMinutes: body.targetMinutes ?? null,
            oneOff: body.oneOff ?? false,
        });
        if (!timer) {
            throw new SessionsTimerRunningException();
        }

        return timer;
    }

    /** FR-03 (A2.6): pauses the timer; an already paused one is returned unchanged. */
    async pauseTimer(userId: string): Promise<ISessionsTimer> {
        return this.requireTimer(
            userId,
            await this.sessionsRepository.pauseTimer(
                userId,
                this.clockService.now(),
            ),
        );
    }

    /** FR-03 (A2.6): resumes the timer; a running one is returned unchanged. */
    async resumeTimer(userId: string): Promise<ISessionsTimer> {
        return this.requireTimer(
            userId,
            await this.sessionsRepository.resumeTimer(
                userId,
                this.clockService.now(),
            ),
        );
    }

    /** Picks, changes or clears the task of the timer; its time goes on unchanged. */
    async setTimerTask(
        userId: string,
        taskId: string | null,
    ): Promise<ISessionsTimer> {
        if (
            taskId &&
            (await this.tasksDomain.getList(userId, { ids: [taskId] }))
                .length === 0
        ) {
            throw new SessionsNotFoundException();
        }
        const timer = await this.sessionsRepository.setTimerTask(
            userId,
            taskId,
        );
        if (!timer) {
            throw new SessionsNoTimerException();
        }

        return timer;
    }

    /**
     * FR-04 (A2.6): under 300 s the timer is discarded, restorable for 5 s; else it becomes a session (source `timer`,
     * the block it started in). A session in the way refuses the stop and the timer keeps running.
     */
    async stopTimer(userId: string): Promise<ISessionsTimerStop> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const now = this.clockService.now();
        const stopped = await this.databaseService.withTransaction(async tx => {
            await this.sessionsRepository.lockUser(userId, tx);
            const timer = await this.sessionsRepository.findTimer(userId, tx);
            if (!timer) {
                throw new SessionsNoTimerException();
            }
            const seconds = this.sessionsUtil.elapsedSeconds(timer, now);
            if (seconds < MIN_SESSION_SECONDS) {
                const restoreToken = randomUUID();
                await this.sessionsRepository.discardTimer(
                    userId,
                    now,
                    restoreToken,
                    tx,
                );

                return { discarded: true as const, restoreToken };
            }
            const minutes = this.sessionsUtil.timerMinutes(seconds);
            await this.refuseOverlap(
                userId,
                timer.startedAt,
                minutes,
                timezone,
                tx,
            );
            const session = await this.sessionsRepository.create(
                userId,
                {
                    areaId: timer.areaId,
                    subCategoryId: timer.subCategoryId,
                    taskId: timer.taskId,
                    startedAt: timer.startedAt,
                    minutes,
                    localDate: localDate(timer.startedAt, timezone),
                    block: timer.block,
                    source: 'timer',
                },
                tx,
            );
            await this.sessionsRepository.deleteTimer(userId, tx);

            return { discarded: false as const, session };
        });
        if (stopped.discarded) {
            return stopped;
        }
        const { taskId } = stopped.session;
        const [[session], openTasks] = await Promise.all([
            this.details(userId, [stopped.session], timezone),
            taskId === null
                ? []
                : this.tasksDomain.getList(userId, {
                      ids: [taskId],
                      open: true,
                  }),
        ]);

        return {
            discarded: false,
            session: session as ISessionsDetail,
            askFinishTask: openTasks.length > 0,
        };
    }

    /** FR-04 (A2.6): brings back, with its original start, a timer discarded less than 5 s ago. */
    async restoreTimer(
        userId: string,
        restoreToken: string,
    ): Promise<ISessionsTimer> {
        const timer = await this.sessionsRepository.restoreTimer(
            userId,
            restoreToken,
            new Date(
                this.clockService.now().getTime() -
                    SessionsTimerRestoreWindowMs,
            ),
        );
        if (!timer) {
            throw new SessionsNoTimerException();
        }

        return timer;
    }

    /**
     * FR-01, FR-03 (A2.9): one token per action for a reminder sent now, each working once for 5 minutes, replacing
     * the previous reminder's; `null` without a running timer.
     */
    async issueTimerActions(
        userId: string,
    ): Promise<Record<TimerAction, string> | null> {
        const pause = this.tokenService.mintToken(
            SessionsActionTokenTtlSeconds,
        );
        const stop = this.tokenService.mintToken(SessionsActionTokenTtlSeconds);
        const tokens = {
            pause: `pause.${pause.token}`,
            stop: `stop.${stop.token}`,
        };
        const stored = await this.sessionsRepository.setActionTokens(
            userId,
            {
                pause: this.tokenService.hashToken(tokens.pause),
                stop: this.tokenService.hashToken(tokens.stop),
            },
            pause.expiresAt,
        );

        return stored ? tokens : null;
    }

    /** FR-02 (A2.9): burns the token, then pauses or stops its owner's timer as the timer routes do. */
    async performTimerAction(token: string): Promise<void> {
        // the request schema allows only `pause.` and `stop.` prefixes
        const action = token.slice(0, token.indexOf('.')) as TimerAction;
        const userId = await this.sessionsRepository.consumeActionToken(
            action,
            this.tokenService.hashToken(token),
            this.clockService.now(),
        );
        if (!userId) {
            throw new SessionsActionTokenInvalidException();
        }
        await (action === 'pause'
            ? this.pauseTimer(userId)
            : this.stopTimer(userId));
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.sessionsRepository.findAllForExport(userId);
    }
}
