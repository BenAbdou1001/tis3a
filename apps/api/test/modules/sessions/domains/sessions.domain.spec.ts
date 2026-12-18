import { BLOCKS } from '@tis3a/contracts';
import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import type { WorkerService } from '@common/worker/services/worker.service';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import { DaysUtil } from '@modules/days/utils/days.util';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { SessionsCreateRequestDto } from '@modules/sessions/dtos/request/sessions.create.request.dto';
import { SessionsInFutureException } from '@modules/sessions/exceptions/sessions.in-future.exception';
import { SessionsNotFoundException } from '@modules/sessions/exceptions/sessions.not-found.exception';
import { SessionsOutOfWindowException } from '@modules/sessions/exceptions/sessions.out-of-window.exception';
import { SessionsOverlapException } from '@modules/sessions/exceptions/sessions.overlap.exception';
import type { SessionsRepository } from '@modules/sessions/repositories/sessions.repository';
import { SessionsUtil } from '@modules/sessions/utils/sessions.util';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('SessionsDomain', () => {
    // Wednesday 16 December 2026, 12:00 in Algiers (UTC+1); the week starts Monday the 14th.
    const now = new Date('2026-12-16T11:00:00.000Z');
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
    };
    const areasDomain = { getList: vi.fn() };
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
        usersDomain.requireLocation.mockResolvedValue({
            timezone: 'Africa/Algiers',
        });
        usersDomain.getOneById.mockResolvedValue({
            settings: { weekStartDow: 0 },
        });
        areasDomain.getList.mockResolvedValue([
            {
                id: 'a',
                name: 'Work',
                subCategories: [{ id: 'sub', name: 'Writing' }],
            },
        ]);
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

    it('reads names as null once the area or task is gone', async () => {
        areasDomain.getList.mockResolvedValue([]);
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
});
