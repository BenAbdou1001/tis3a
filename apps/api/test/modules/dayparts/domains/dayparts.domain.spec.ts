import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { PrayerService } from '@common/prayer/services/prayer.service';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import { DaypartsDomain } from '@modules/dayparts/domains/dayparts.domain';
import { DaypartsNotFoundException } from '@modules/dayparts/exceptions/dayparts.not-found.exception';
import { DaypartsOverException } from '@modules/dayparts/exceptions/dayparts.over.exception';
import type { DaypartsRepository } from '@modules/dayparts/repositories/dayparts.repository';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import type { PlansDomain } from '@modules/plans/domains/plans.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('DaypartsDomain', () => {
    // Wednesday 16 December 2026, 10:00 in Algiers (UTC+1).
    const clock = { now: () => new Date('2026-12-16T09:00:00.000Z') };
    const block = (
        name: string,
        startMinute: number,
        endMinute: number,
        exists = true,
    ) => ({ name, startMinute, endMinute, type: 'focus', exists });
    const day = {
        date: '2026-12-16',
        blocks: [
            block('before_fajr', 0, 380),
            block('after_fajr', 410, 690),
            block('after_dhuhr', 780, 870),
            block('before_asr', 870, 870, false),
        ],
    };
    const repository = {
        findByDate: vi.fn(),
        save: vi.fn(),
        delete: vi.fn(),
        findAllForExport: vi.fn(),
    };
    const users = { requireLocation: vi.fn(), getOneById: vi.fn() };
    const areas = { holdActive: vi.fn(), getList: vi.fn() };
    const days = { dayFor: vi.fn() };
    const plans = { getWeek: vi.fn(), getSchedule: vi.fn() };
    const database = {
        withTransaction: vi.fn(async (run: (tx: string) => unknown) =>
            run('tx'),
        ),
    };
    const domain = new DaypartsDomain(
        repository as unknown as DaypartsRepository,
        new DaypartsUtil(),
        users as unknown as UsersDomain,
        areas as unknown as AreasDomain,
        days as unknown as DaysDomain,
        plans as unknown as PlansDomain,
        new PrayerService(),
        database as unknown as DatabaseService,
        clock as unknown as ClockService,
    );
    const hour = { areaId: 'a1', minutes: 60 };

    beforeEach(() => {
        vi.clearAllMocks();
        repository.findByDate.mockResolvedValue([]);
        repository.save.mockImplementation(async values => values);
        users.requireLocation.mockResolvedValue({ timezone: 'Africa/Algiers' });
        users.getOneById.mockResolvedValue({ settings: { weekStartDow: 0 } });
        areas.getList.mockResolvedValue([{ id: 'a1' }, { id: 'a2' }]);
        days.dayFor.mockResolvedValue(day);
        plans.getWeek.mockResolvedValue({});
        plans.getSchedule.mockResolvedValue({
            days: [
                {
                    day,
                    owners: new Map([
                        ['after_dhuhr', { areaId: 'a2', minutes: 90 }],
                    ]),
                },
            ],
        });
    });

    it('divides a block ahead from its start, and keeps what was suggested', async () => {
        await domain.update('u1', 'after_dhuhr', [
            hour,
            { areaId: null, minutes: 45 },
        ]);

        expect(areas.holdActive).toHaveBeenCalledWith('u1', 'a1', 'tx');
        expect(plans.getWeek).toHaveBeenCalledWith('u1', '2026-12-14');
        expect(repository.save).toHaveBeenCalledWith(
            {
                userId: 'u1',
                localDate: '2026-12-16',
                block: 'after_dhuhr',
                startMinute: 780,
                parts: [hour, { areaId: null, minutes: 30 }],
                suggestedType: 'focus',
                suggestedAreaId: 'a2',
            },
            'tx',
        );
    });

    it('divides the running block from now, and keeps that start on the next change', async () => {
        await domain.update('u1', 'after_fajr', [hour]);
        expect(repository.save.mock.lastCall?.[0].startMinute).toBe(600);

        repository.findByDate.mockResolvedValue([
            { block: 'after_fajr', startMinute: 500 },
        ]);
        await domain.update('u1', 'after_fajr', [hour]);
        expect(repository.save.mock.lastCall?.[0].startMinute).toBe(500);
    });

    it('works without a plan: nothing was suggested', async () => {
        plans.getWeek.mockResolvedValue(null);

        await domain.update('u1', 'after_dhuhr', []);

        expect(plans.getSchedule).not.toHaveBeenCalled();
        expect(repository.save.mock.lastCall?.[0]).toMatchObject({
            parts: [],
            suggestedAreaId: null,
        });
    });

    it('refuses a block that is over, one that does not exist today, and an area that is not the user’s', async () => {
        await expect(
            domain.update('u1', 'before_fajr', [hour]),
        ).rejects.toThrow(DaypartsOverException);
        await expect(domain.update('u1', 'before_asr', [hour])).rejects.toThrow(
            DaypartsNotFoundException,
        );
        await expect(
            domain.update('u1', 'after_dhuhr', [
                { areaId: 'other', minutes: 30 },
            ]),
        ).rejects.toThrow(DaypartsNotFoundException);
        expect(repository.save).not.toHaveBeenCalled();
    });

    it('divides a block of a later day of this week from its start, even one whose time has passed today', async () => {
        const friday = { ...day, date: '2026-12-18' };
        days.dayFor.mockResolvedValue(friday);
        plans.getSchedule.mockResolvedValue({
            days: [
                {
                    day: friday,
                    owners: new Map([
                        ['before_fajr', { areaId: 'a1', minutes: 90 }],
                    ]),
                },
            ],
        });

        await domain.update('u1', 'before_fajr', [hour], '2026-12-18');

        expect(days.dayFor).toHaveBeenCalledWith('u1', '2026-12-18');
        expect(repository.save.mock.lastCall?.[0]).toMatchObject({
            localDate: '2026-12-18',
            startMinute: 0,
            suggestedAreaId: 'a1',
        });
        await domain.delete('u1', 'before_fajr', '2026-12-20');
        expect(repository.delete.mock.lastCall?.[0]).toMatchObject({
            localDate: '2026-12-20',
        });
    });

    it('refuses a past day and a day after this week', async () => {
        for (const [date, exception] of [
            ['2026-12-15', DaypartsOverException],
            ['2026-12-21', DaypartsNotFoundException],
        ] as const) {
            await expect(
                domain.update('u1', 'after_dhuhr', [hour], date),
            ).rejects.toThrow(exception);
            await expect(
                domain.delete('u1', 'after_dhuhr', date),
            ).rejects.toThrow(exception);
        }
        expect(repository.save).not.toHaveBeenCalled();
        expect(repository.delete).not.toHaveBeenCalled();
    });

    it('deletes the division of today only', async () => {
        await domain.delete('u1', 'after_dhuhr');

        expect(repository.delete).toHaveBeenCalledWith({
            userId: 'u1',
            localDate: '2026-12-16',
            block: 'after_dhuhr',
        });
    });
});
