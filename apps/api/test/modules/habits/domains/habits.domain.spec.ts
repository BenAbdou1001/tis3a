import { BLOCKS } from '@tis3a/contracts';
import type { Block, BlockType } from '@tis3a/contracts';
import type { ClockService } from '@common/clock/services/clock.service';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import { DaysUtil } from '@modules/days/utils/days.util';
import { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { HabitsAlreadyCheckedException } from '@modules/habits/exceptions/habits.already-checked.exception';
import { HabitsNotFoundException } from '@modules/habits/exceptions/habits.not-found.exception';
import { HabitsNotTodayException } from '@modules/habits/exceptions/habits.not-today.exception';
import type { IHabitCheck } from '@modules/habits/interfaces/habits.interface';
import type { HabitsRepository } from '@modules/habits/repositories/habits.repository';
import { HabitsUtil } from '@modules/habits/utils/habits.util';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('HabitsDomain', () => {
    const habit = {
        id: 'h1',
        userId: 'u1',
        name: 'Quran',
        swatch: 'teal',
        block: 'before_asr',
        minutes: 60,
        position: 0,
        archivedAt: null,
        // An older row: it began the day it was added.
        startsOn: null as string | null,
        createdAt: new Date('2026-12-14T08:00:00.000Z'),
    };
    let checks: IHabitCheck[] = [];
    const habitsRepository = {
        findActive: vi.fn(async () => [habit]),
        findOneActive: vi.fn(async (): Promise<typeof habit | null> => habit),
        create: vi.fn(),
        update: vi.fn(),
        archive: vi.fn(),
        findChecks: vi.fn(async () => checks),
        createCheck: vi.fn(async (_userId: string, check: IHabitCheck) => {
            checks.push(check);
            return check;
        }),
        deleteCheck: vi.fn(),
    };
    const types = Object.fromEntries(
        BLOCKS.map(block => [block, 'focus']),
    ) as Record<Block, BlockType>;
    // Asr at 15:30 UTC: the before_asr habit of 60 minutes runs 14:30–15:30.
    const blocks = blocksForDay(
        { fajr: 360, dhuhr: 750, asr: 930, maghrib: 1080, isha: 1140 },
        types,
    );
    let now = new Date('2026-12-19T14:00:00.000Z');
    const domain = new HabitsDomain(
        habitsRepository as unknown as HabitsRepository,
        new HabitsUtil(),
        {
            requireLocation: vi.fn(async () => ({ timezone: 'UTC' })),
            getOneById: vi.fn(async () => ({ settings: { weekStartDow: 0 } })),
        } as unknown as UsersDomain,
        {
            dayFor: vi.fn(async (_userId: string, date: string) => ({
                date,
                timezone: 'UTC',
                blocks,
                times: {
                    instants: { isha: new Date(`${date}T19:00:00.000Z`) },
                },
            })),
        } as unknown as DaysDomain,
        new DaysUtil(),
        { now: () => now } as ClockService,
    );

    beforeEach(() => {
        vi.clearAllMocks();
        checks = [];
    });

    it('checks on time inside the window, for the local date', async () => {
        now = new Date('2026-12-19T14:45:00.000Z');

        const result = await domain.check('u1', 'h1');

        expect(habitsRepository.createCheck).toHaveBeenCalledWith('u1', {
            habitId: 'h1',
            localDate: '2026-12-19',
            checkedAt: now,
            late: false,
        });
        expect(result.status).toBe('done');
        expect(result.streak.current).toBe(1);
    });

    it('records a check after the window as late, and it still counts', async () => {
        now = new Date('2026-12-19T16:00:00.000Z');

        const result = await domain.check('u1', 'h1');

        expect(checks[0].late).toBe(true);
        expect(result).toMatchObject({
            status: 'late',
            streak: { current: 1 },
        });
    });

    it.each([
        ['before its time', '14:00', '2026-12-19'],
        ['in its time', '15:29', '2026-12-19'],
        ['once its time is over', '15:30', '2026-12-20'],
    ])(
        'begins a habit added %s on the right day',
        async (_, time, startsOn) => {
            now = new Date(`2026-12-19T${time}:00.000Z`);
            habitsRepository.create.mockResolvedValue(habit);

            await domain.create('u1', {
                name: 'Quran',
                block: 'before_asr',
                minutes: 60,
            });

            expect(habitsRepository.create).toHaveBeenCalledWith(
                'u1',
                expect.objectContaining({ startsOn }),
            );
        },
    );

    describe('a habit that begins tomorrow', () => {
        const added = { ...habit, startsOn: '2026-12-20' };
        beforeEach(() => {
            habitsRepository.findActive.mockResolvedValue([added]);
            habitsRepository.findOneActive.mockResolvedValue(added);
        });
        afterEach(() => {
            habitsRepository.findActive.mockResolvedValue([habit]);
            habitsRepository.findOneActive.mockResolvedValue(habit);
        });

        it('is not missed tonight, and tonight is no day of its record', async () => {
            now = new Date('2026-12-19T20:00:00.000Z');
            expect((await domain.getList('u1'))[0].status).toBe('tomorrow');

            now = new Date('2026-12-20T20:00:00.000Z');
            const [next] = await domain.getList('u1');
            expect(next.status).toBe('missed');
            expect(next.week).toContainEqual({
                date: '2026-12-19',
                state: 'none',
            });
        });

        it('can be done tonight all the same: on time, and it counts', async () => {
            now = new Date('2026-12-19T20:00:00.000Z');
            expect(await domain.check('u1', 'h1')).toMatchObject({
                status: 'done',
                streak: { current: 1 },
            });

            now = new Date('2026-12-20T15:00:00.000Z');
            expect((await domain.getList('u1'))[0].streak.current).toBe(1);
        });
    });

    it('refuses a second check today with alreadyChecked', async () => {
        habitsRepository.createCheck.mockResolvedValueOnce(null as never);

        await expect(domain.check('u1', 'h1')).rejects.toThrow(
            HabitsAlreadyCheckedException,
        );
    });

    it('answers notFound when the habit was archived between the read and the check', async () => {
        habitsRepository.createCheck.mockResolvedValueOnce(null as never);
        habitsRepository.findOneActive
            .mockResolvedValueOnce(habit)
            .mockResolvedValueOnce(null);

        await expect(domain.check('u1', 'h1')).rejects.toThrow(
            HabitsNotFoundException,
        );
    });

    it('refuses a habit that is not an active one of the user', async () => {
        habitsRepository.findOneActive.mockResolvedValue(null);

        await expect(domain.check('u2', 'h1')).rejects.toThrow(
            HabitsNotFoundException,
        );
        await expect(domain.uncheck('u2', 'h1')).rejects.toThrow(
            HabitsNotFoundException,
        );
        await expect(domain.getHistory('u2', 'h1')).rejects.toThrow(
            HabitsNotFoundException,
        );
        habitsRepository.findOneActive.mockResolvedValue(habit);
    });

    it("undoes only today's check, else notToday", async () => {
        now = new Date('2026-12-19T16:00:00.000Z');
        habitsRepository.deleteCheck.mockResolvedValueOnce(true);

        expect((await domain.uncheck('u1', 'h1')).status).toBe('missed');
        expect(habitsRepository.deleteCheck).toHaveBeenCalledWith(
            'u1',
            'h1',
            '2026-12-19',
        );

        habitsRepository.deleteCheck.mockResolvedValueOnce(false);
        await expect(domain.uncheck('u1', 'h1')).rejects.toThrow(
            HabitsNotTodayException,
        );
    });

    it("checks and undoes yesterday until today's Isha, always late", async () => {
        now = new Date('2026-12-19T18:59:00.000Z');

        const result = await domain.check('u1', 'h1', '2026-12-18');

        expect(checks).toEqual([
            {
                habitId: 'h1',
                localDate: '2026-12-18',
                checkedAt: now,
                late: true,
            },
        ]);
        // Answers the habit as it is today: yesterday counts in the streak, today is still open.
        expect(result).toMatchObject({
            status: 'missed',
            streak: { current: 1 },
        });

        habitsRepository.deleteCheck.mockResolvedValueOnce(true);
        await domain.uncheck('u1', 'h1', '2026-12-18');
        expect(habitsRepository.deleteCheck).toHaveBeenCalledWith(
            'u1',
            'h1',
            '2026-12-18',
        );
    });

    it.each([
        ["yesterday from today's Isha", '19:00', '2026-12-18'],
        ['an older day', '12:00', '2026-12-17'],
        ['tomorrow', '12:00', '2026-12-20'],
    ])('refuses %s', async (_name, time, date) => {
        now = new Date(`2026-12-19T${time}:00.000Z`);

        await expect(domain.check('u1', 'h1', date)).rejects.toThrow(
            HabitsNotTodayException,
        );
        await expect(domain.uncheck('u1', 'h1', date)).rejects.toThrow(
            HabitsNotTodayException,
        );
        expect(checks).toEqual([]);
    });

    it('lists each habit with only its own checks in its streak and week', async () => {
        now = new Date('2026-12-16T10:00:00.000Z');
        checks = [
            { habitId: 'h1', localDate: '2026-12-14', late: false },
            { habitId: 'other', localDate: '2026-12-15', late: false },
        ] as IHabitCheck[];

        const [item] = await domain.getList('u1');

        expect(item.streak).toMatchObject({
            current: 1,
            restDayUsedThisWeek: true,
        });
        expect(item.week.map(day => day.state)).toEqual([
            'done',
            'rest',
            'today',
            'ahead',
            'ahead',
            'ahead',
            'ahead',
        ]);
        expect(item.status).toBe('upcoming');
    });

    it('gives a new habit the first swatch by default', async () => {
        habitsRepository.create.mockResolvedValue(habit);

        await domain.create('u1', {
            name: 'Walk',
            block: 'after_asr',
            minutes: 30,
        });

        expect(habitsRepository.create).toHaveBeenCalledWith(
            'u1',
            expect.objectContaining({ name: 'Walk', swatch: 'violet' }),
        );
    });

    it('answers notFound when an update or archive finds no active habit', async () => {
        habitsRepository.update.mockResolvedValue(null);
        habitsRepository.archive.mockResolvedValue(false);

        await expect(domain.update('u2', 'h1', { name: 'X' })).rejects.toThrow(
            HabitsNotFoundException,
        );
        await expect(domain.archive('u2', 'h1')).rejects.toThrow(
            HabitsNotFoundException,
        );
    });
});
