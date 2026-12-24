import { BLOCKS } from '@tis3a/contracts';
import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import type { TokenService } from '@common/token/services/token.service';
import type { WorkerService } from '@common/worker/services/worker.service';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import { DaysUtil } from '@modules/days/utils/days.util';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { SessionsCreateRequestDto } from '@modules/sessions/dtos/request/sessions.create.request.dto';
import { SessionsActionTokenInvalidException } from '@modules/sessions/exceptions/sessions.action-token-invalid.exception';
import { SessionsInFutureException } from '@modules/sessions/exceptions/sessions.in-future.exception';
import { SessionsNoTimerException } from '@modules/sessions/exceptions/sessions.no-timer.exception';
import { SessionsNotFoundException } from '@modules/sessions/exceptions/sessions.not-found.exception';
import { SessionsOutOfWindowException } from '@modules/sessions/exceptions/sessions.out-of-window.exception';
import { SessionsOverlapException } from '@modules/sessions/exceptions/sessions.overlap.exception';
import { SessionsTimerRunningException } from '@modules/sessions/exceptions/sessions.timer-running.exception';
import type { SessionsRepository } from '@modules/sessions/repositories/sessions.repository';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('SessionsDomain', () => {
    // Wednesday 16 December 2026, 12:00 in Algiers (UTC+1); the week starts Monday the 14th.
    let now = new Date('2026-12-16T11:00:00.000Z');
    const sessionsRepository = {
        lockUser: vi.fn(),
        findOverlap: vi.fn(),
        findByDates: vi.fn(),
        findOneDeleted: vi.fn(),
        countByTask: vi.fn(),
        create: vi.fn(),
        softDelete: vi.fn(),
        restore: vi.fn(),
        purgeDeleted: vi.fn(),
        findTimer: vi.fn(),
        startTimer: vi.fn(),
        setTimerTask: vi.fn(),
        pauseTimer: vi.fn(),
        resumeTimer: vi.fn(),
        discardTimer: vi.fn(),
        restoreTimer: vi.fn(),
        deleteTimer: vi.fn(),
        setActionTokens: vi.fn(),
        consumeActionToken: vi.fn(),
    };
    const tokenService = {
        mintToken: vi.fn((ttl: number) => ({
            token: `t${tokenService.mintToken.mock.calls.length}`,
            hash: 'unused',
            expiresAt: new Date(now.getTime() + ttl * 1000),
        })),
        hashToken: (token: string) => `#${token}`,
    };
    const areasDomain = { getList: vi.fn(), getAll: vi.fn() };
    const tasksDomain = { getList: vi.fn(), useSessionCounts: vi.fn() };
    const daysDomain = { dayFor: vi.fn() };
    const usersDomain = { getOneById: vi.fn(), requireLocation: vi.fn() };
    const workerService = { registerIntervalJob: vi.fn() };
    const databaseService = {
        withTransaction: vi.fn(
            async (callback: (tx: unknown) => Promise<unknown>) =>
                callback('tx'),
        ),
    };
    const domain = new SessionsDomain(
        sessionsRepository as unknown as SessionsRepository,
        new SessionsUtil(),
        areasDomain as unknown as AreasDomain,
        tasksDomain as unknown as TasksDomain,
        daysDomain as unknown as DaysDomain,
        new DaysUtil(),
        usersDomain as unknown as UsersDomain,
        databaseService as unknown as DatabaseService,
        { now: () => now } as unknown as ClockService,
        new PrayerService(),
        workerService as unknown as WorkerService,
        tokenService as unknown as TokenService,
    );
    const body = (
        changes: Partial<SessionsCreateRequestDto> = {},
    ): SessionsCreateRequestDto => ({
        areaId: 'a',
        date: '2026-12-16',
        startMinute: 540,
        minutes: 60,
        ...changes,
    });
    const stored = (changes: object = {}) => ({
        id: 's',
        userId: 'u',
        areaId: 'a',
        subCategoryId: 'sub',
        taskId: 't',
        startedAt: new Date('2026-12-16T08:00:00.000Z'),
        minutes: 60,
        localDate: '2026-12-16',
        block: 'after_fajr',
        source: 'manual',
        deletedAt: null,
        createdAt: now,
        ...changes,
    });

    beforeEach(() => {
        vi.clearAllMocks();
        now = new Date('2026-12-16T11:00:00.000Z');
        usersDomain.requireLocation.mockResolvedValue({
            timezone: 'Africa/Algiers',
        });
        usersDomain.getOneById.mockResolvedValue({
            settings: { weekStartDow: 0 },
        });
        const work = {
            id: 'a',
            name: 'Work',
            subCategories: [{ id: 'sub', name: 'Writing' }],
        };
        areasDomain.getList.mockResolvedValue([work]);
        areasDomain.getAll.mockResolvedValue([work]);
        tasksDomain.getList.mockResolvedValue([{ id: 't', title: 'Draft' }]);
        daysDomain.dayFor.mockResolvedValue({
            blocks: blocksForDay(
                { fajr: 382, dhuhr: 760, asr: 902, maghrib: 1048, isha: 1135 },
                Object.fromEntries(BLOCKS.map(b => [b, 'focus'])) as never,
            ),
        });
        sessionsRepository.findOverlap.mockResolvedValue(null);
        sessionsRepository.create.mockImplementation(
            async (_u, values: object) => stored(values),
        );
    });

    it('registers the session counts for tasks and the purge job at bootstrap', () => {
        domain.onApplicationBootstrap();

        expect(tasksDomain.useSessionCounts).toHaveBeenCalledOnce();
        expect(workerService.registerIntervalJob).toHaveBeenCalledWith(
            'sessions.purge',
            3600,
            expect.any(Function),
        );
    });

    it.each([
        [
            'a later date',
            body({ date: '2026-12-17' }),
            SessionsInFutureException,
        ],
        // 11:30 + 31 minutes ends at 12:01, after now
        [
            'an end after now',
            body({ startMinute: 690, minutes: 31 }),
            SessionsInFutureException,
        ],
        [
            'last week',
            body({ date: '2026-12-13' }),
            SessionsOutOfWindowException,
        ],
        [
            '8 days back',
            body({ date: '2026-12-08' }),
            SessionsOutOfWindowException,
        ],
        ['an unknown area', body({ areaId: 'x' }), SessionsNotFoundException],
        [
            'a sub-category of no area of the user',
            body({ subCategoryId: 'x' }),
            SessionsNotFoundException,
        ],
    ])('refuses %s and writes nothing', async (_name, input, error) => {
        await expect(domain.create('u', input)).rejects.toBeInstanceOf(error);
        expect(sessionsRepository.create).not.toHaveBeenCalled();
    });

    it('refuses an unknown task', async () => {
        tasksDomain.getList.mockResolvedValue([]);

        await expect(
            domain.create('u', body({ taskId: 'x' })),
        ).rejects.toBeInstanceOf(SessionsNotFoundException);
    });

    it('refuses an overlap with the other session in metadata', async () => {
        sessionsRepository.findOverlap.mockResolvedValue(
            stored({ id: 'other', minutes: 45 }),
        );

        const error = await domain.create('u', body()).catch(e => e);

        expect(error).toBeInstanceOf(SessionsOverlapException);
        expect(error.metadata).toEqual({
            session: {
                id: 'other',
                date: '2026-12-16',
                startMinute: 540,
                minutes: 45,
            },
        });
        expect(sessionsRepository.lockUser).toHaveBeenCalledWith('u', 'tx');
    });

    it('stores a manual session at its local instant, in the block of its start, with its names', async () => {
        const session = await domain.create(
            'u',
            body({ subCategoryId: 'sub', taskId: 't', minutes: 30 }),
        );

        expect(sessionsRepository.findOverlap).toHaveBeenCalledWith(
            'u',
            new Date('2026-12-16T08:00:00.000Z'),
            new Date('2026-12-16T08:30:00.000Z'),
            'tx',
        );
        expect(sessionsRepository.create).toHaveBeenCalledWith(
            'u',
            {
                areaId: 'a',
                subCategoryId: 'sub',
                taskId: 't',
                startedAt: new Date('2026-12-16T08:00:00.000Z'),
                minutes: 30,
                localDate: '2026-12-16',
                block: 'after_fajr',
                source: 'manual',
            },
            'tx',
        );
        expect(session).toMatchObject({
            startMinute: 540,
            areaName: 'Work',
            subCategoryName: 'Writing',
            taskTitle: 'Draft',
        });
    });

    it('accepts an earlier day of this week and a session ending exactly now', async () => {
        await domain.create('u', body({ date: '2026-12-14' }));
        await domain.create('u', body({ startMinute: 660, minutes: 60 }));

        expect(sessionsRepository.create).toHaveBeenCalledTimes(2);
    });

    it('keeps the names of an archived area', async () => {
        areasDomain.getList.mockResolvedValue([]);
        sessionsRepository.findByDates.mockResolvedValue([stored()]);

        const [session] = await domain.getList('u', '2026-12-14', '2026-12-20');

        expect(session).toMatchObject({
            areaName: 'Work',
            subCategoryName: 'Writing',
        });
    });

    it('reads names as null once the area or task is gone', async () => {
        areasDomain.getAll.mockResolvedValue([]);
        tasksDomain.getList.mockResolvedValue([]);
        sessionsRepository.findByDates.mockResolvedValue([stored()]);

        const [session] = await domain.getList('u', '2026-12-14', '2026-12-20');

        expect(session).toMatchObject({
            areaName: null,
            subCategoryName: null,
            taskTitle: null,
        });
    });

    it('refuses to delete a session that is not a non-deleted one of the user', async () => {
        sessionsRepository.softDelete.mockResolvedValue(false);

        await expect(domain.delete('u', 's')).rejects.toBeInstanceOf(
            SessionsNotFoundException,
        );
        expect(sessionsRepository.softDelete).toHaveBeenCalledWith(
            'u',
            's',
            now,
        );
    });

    it('restores only a deletion of the last day, checking overlaps again', async () => {
        sessionsRepository.findOneDeleted.mockResolvedValue(null);
        await expect(domain.restore('u', 's')).rejects.toBeInstanceOf(
            SessionsNotFoundException,
        );
        expect(sessionsRepository.findOneDeleted).toHaveBeenCalledWith(
            'u',
            's',
            new Date('2026-12-15T11:00:00.000Z'),
            'tx',
        );

        sessionsRepository.findOneDeleted.mockResolvedValue(stored());
        sessionsRepository.findOverlap.mockResolvedValue(
            stored({ id: 'other' }),
        );
        await expect(domain.restore('u', 's')).rejects.toBeInstanceOf(
            SessionsOverlapException,
        );

        sessionsRepository.findOverlap.mockResolvedValue(null);
        // Purged between the read and the restore.
        sessionsRepository.restore.mockResolvedValue(null);
        await expect(domain.restore('u', 's')).rejects.toBeInstanceOf(
            SessionsNotFoundException,
        );

        sessionsRepository.restore.mockResolvedValue(stored());
        expect((await domain.restore('u', 's')).id).toBe('s');
    });

    it('purges deletions older than a day', async () => {
        sessionsRepository.purgeDeleted.mockResolvedValue(3);

        expect(await domain.purge()).toBe(3);
        expect(sessionsRepository.purgeDeleted).toHaveBeenCalledWith(
            new Date('2026-12-15T11:00:00.000Z'),
        );
    });

    describe('timer', () => {
        // Started at 12:00 in Algiers, minute 720.
        const running = (changes: object = {}) => ({
            userId: 'u',
            areaId: 'a',
            subCategoryId: null,
            taskId: 't',
            block: 'before_dhuhr',
            startedAt: new Date('2026-12-16T11:00:00.000Z'),
            targetMinutes: null,
            pausedAt: null,
            pausedSeconds: 0,
            oneOff: false,
            discardedAt: null,
            restoreToken: null,
            createdAt: new Date('2026-12-16T11:00:00.000Z'),
            ...changes,
        });
        const stopAfter = async (seconds: number, changes: object = {}) => {
            now = new Date(
                Date.parse('2026-12-16T11:00:00.000Z') + seconds * 1000,
            );
            sessionsRepository.findTimer.mockResolvedValue(running(changes));

            return domain.stopTimer('u');
        };

        it('starts now under the block holding now, refused while one runs', async () => {
            sessionsRepository.startTimer.mockImplementation(
                async (_u, values: object) => running(values),
            );

            await domain.startTimer('u', { areaId: 'a', targetMinutes: 30 });

            expect(sessionsRepository.startTimer).toHaveBeenCalledWith('u', {
                areaId: 'a',
                subCategoryId: null,
                taskId: null,
                // 12:00 sits in the hour before Dhuhr (12:40).
                block: 'before_dhuhr',
                startedAt: now,
                targetMinutes: 30,
                oneOff: false,
            });

            sessionsRepository.startTimer.mockResolvedValue(null);
            await expect(
                domain.startTimer('u', { areaId: 'a' }),
            ).rejects.toBeInstanceOf(SessionsTimerRunningException);
            await expect(
                domain.startTimer('u', { areaId: 'other' }),
            ).rejects.toBeInstanceOf(SessionsNotFoundException);
        });

        it('changes or clears the task of the timer, only to one of the user, and needs a timer', async () => {
            sessionsRepository.setTimerTask.mockImplementation(
                async (_userId, taskId) => running({ taskId }),
            );
            tasksDomain.getList.mockResolvedValue([{ id: 't' }]);
            expect((await domain.setTimerTask('u', 't')).taskId).toBe('t');
            expect((await domain.setTimerTask('u', null)).taskId).toBeNull();

            tasksDomain.getList.mockResolvedValue([]);
            await expect(domain.setTimerTask('u', 'x')).rejects.toBeInstanceOf(
                SessionsNotFoundException,
            );
            sessionsRepository.setTimerTask.mockResolvedValue(null);
            await expect(domain.setTimerTask('u', null)).rejects.toBeInstanceOf(
                SessionsNoTimerException,
            );
        });

        it('pauses and resumes idempotently; without a timer it is a 404', async () => {
            const paused = running({ pausedAt: now });
            sessionsRepository.pauseTimer.mockResolvedValue(null);
            sessionsRepository.findTimer.mockResolvedValue(paused);
            expect(await domain.pauseTimer('u')).toBe(paused);

            sessionsRepository.resumeTimer.mockResolvedValue(running());
            expect((await domain.resumeTimer('u')).pausedAt).toBeNull();
            expect(sessionsRepository.resumeTimer).toHaveBeenCalledWith(
                'u',
                now,
            );

            sessionsRepository.findTimer.mockResolvedValue(null);
            sessionsRepository.resumeTimer.mockResolvedValue(null);
            await expect(domain.pauseTimer('u')).rejects.toBeInstanceOf(
                SessionsNoTimerException,
            );
            await expect(domain.resumeTimer('u')).rejects.toBeInstanceOf(
                SessionsNoTimerException,
            );
        });

        it('discards 299 s with a restore token and saves nothing', async () => {
            const stopped = await stopAfter(299);

            expect(stopped).toEqual({
                discarded: true,
                restoreToken: expect.any(String),
            });
            expect(sessionsRepository.discardTimer).toHaveBeenCalledWith(
                'u',
                now,
                stopped.discarded ? stopped.restoreToken : '',
                'tx',
            );
            expect(sessionsRepository.create).not.toHaveBeenCalled();
        });

        it('saves 300 s as a 5-minute timer session in the block it started in', async () => {
            const stopped = await stopAfter(300);

            expect(sessionsRepository.create).toHaveBeenCalledWith(
                'u',
                {
                    areaId: 'a',
                    subCategoryId: null,
                    taskId: 't',
                    startedAt: new Date('2026-12-16T11:00:00.000Z'),
                    minutes: 5,
                    localDate: '2026-12-16',
                    block: 'before_dhuhr',
                    source: 'timer',
                },
                'tx',
            );
            expect(sessionsRepository.deleteTimer).toHaveBeenCalledWith(
                'u',
                'tx',
            );
            expect(stopped).toMatchObject({
                discarded: false,
                askFinishTask: true,
                session: { minutes: 5, taskTitle: 'Draft' },
            });
            expect(tasksDomain.getList).toHaveBeenCalledWith('u', {
                ids: ['t'],
                open: true,
            });
        });

        it('counts a paused timer up to its pause, without paused seconds', async () => {
            // Paused at 12:20 after 600 s paused: 600 s counted.
            await stopAfter(3600, {
                pausedAt: new Date('2026-12-16T11:20:00.000Z'),
                pausedSeconds: 600,
            });

            expect(sessionsRepository.create).toHaveBeenCalledWith(
                'u',
                expect.objectContaining({ minutes: 10 }),
                'tx',
            );
        });

        it('does not ask to finish a done task or no task', async () => {
            tasksDomain.getList.mockResolvedValue([]);
            expect(await stopAfter(600)).toMatchObject({
                askFinishTask: false,
            });
            expect(await stopAfter(600, { taskId: null })).toMatchObject({
                askFinishTask: false,
            });
        });

        it('refuses a stop overlapping a session and keeps the timer', async () => {
            sessionsRepository.findOverlap.mockResolvedValue(stored());

            await expect(stopAfter(900)).rejects.toBeInstanceOf(
                SessionsOverlapException,
            );
            expect(sessionsRepository.deleteTimer).not.toHaveBeenCalled();
        });

        it('answers 404 when stopping without a timer', async () => {
            sessionsRepository.findTimer.mockResolvedValue(null);

            await expect(domain.stopTimer('u')).rejects.toBeInstanceOf(
                SessionsNoTimerException,
            );
        });

        it('restores only a discard of the last 5 s', async () => {
            sessionsRepository.restoreTimer.mockResolvedValue(null);
            await expect(domain.restoreTimer('u', 'r')).rejects.toBeInstanceOf(
                SessionsNoTimerException,
            );
            expect(sessionsRepository.restoreTimer).toHaveBeenCalledWith(
                'u',
                'r',
                new Date('2026-12-16T10:59:55.000Z'),
            );

            sessionsRepository.restoreTimer.mockResolvedValue(running());
            expect((await domain.restoreTimer('u', 'r')).startedAt).toEqual(
                new Date('2026-12-16T11:00:00.000Z'),
            );
        });

        it('issues a 5-minute token per action on a running timer, and none without one', async () => {
            sessionsRepository.setActionTokens.mockResolvedValueOnce(true);
            const tokens = await domain.issueTimerActions('u');

            expect(tokens).toEqual({
                pause: expect.stringMatching(/^pause\./),
                stop: expect.stringMatching(/^stop\./),
            });
            expect(sessionsRepository.setActionTokens).toHaveBeenCalledWith(
                'u',
                { pause: `#${tokens?.pause}`, stop: `#${tokens?.stop}` },
                new Date('2026-12-16T11:05:00.000Z'),
            );

            sessionsRepository.setActionTokens.mockResolvedValueOnce(false);
            expect(await domain.issueTimerActions('u')).toBeNull();
        });

        it('refuses an unknown, used or expired action token and touches no timer', async () => {
            sessionsRepository.consumeActionToken.mockResolvedValue(null);

            await expect(
                domain.performTimerAction('stop.x'),
            ).rejects.toBeInstanceOf(SessionsActionTokenInvalidException);
            expect(sessionsRepository.consumeActionToken).toHaveBeenCalledWith(
                'stop',
                '#stop.x',
                now,
            );
            expect(sessionsRepository.findTimer).not.toHaveBeenCalled();
        });

        it("pauses the token owner's timer", async () => {
            sessionsRepository.consumeActionToken.mockResolvedValue('u');
            sessionsRepository.pauseTimer.mockResolvedValue(running());

            await domain.performTimerAction('pause.x');

            expect(sessionsRepository.pauseTimer).toHaveBeenCalledWith(
                'u',
                now,
            );
        });

        it('applies the discard rule to a stop action under 300 s', async () => {
            sessionsRepository.consumeActionToken.mockResolvedValue('u');
            now = new Date('2026-12-16T11:04:59.000Z');
            sessionsRepository.findTimer.mockResolvedValue(running());

            await domain.performTimerAction('stop.x');

            expect(sessionsRepository.discardTimer).toHaveBeenCalled();
            expect(sessionsRepository.create).not.toHaveBeenCalled();
        });
    });
});
