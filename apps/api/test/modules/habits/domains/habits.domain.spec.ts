import { BLOCKS } from '@tis3a/contracts';
import type { Block, BlockType } from '@tis3a/contracts';
import type { ClockService } from '@common/clock/services/clock.service';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { HabitsAlreadyCheckedException } from '@modules/habits/exceptions/habits.already-checked.exception';
import { HabitsNotFoundException } from '@modules/habits/exceptions/habits.not-found.exception';
import { HabitsNotTodayException } from '@modules/habits/exceptions/habits.not-today.exception';
import type { HabitsRepository } from '@modules/habits/repositories/habits.repository';
import { HabitsUtil } from '@modules/habits/utils/habits.util';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('HabitsDomain', () => {
    const habitsRepository = {
        findActive: vi.fn(),
        findOneActive: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        archive: vi.fn(),
        findChecks: vi.fn(),
        createCheck: vi.fn(),
        deleteCheck: vi.fn(),
    };
    const types = Object.fromEntries(
        BLOCKS.map(block => [block, 'focus']),
    ) as Record<Block, BlockType>;
    const blocks = blocksForDay(
        { fajr: 360, dhuhr: 750, asr: 930, maghrib: 1080, isha: 1140 },
        types,
    );
    let now = new Date('2026-12-19T14:00:00.000Z');
    const domain = new HabitsDomain(
        habitsRepository as unknown as HabitsRepository,
        new HabitsUtil(),
        {
            requireLocation: vi.fn().mockResolvedValue({ timezone: 'UTC' }),
        } as unknown as UsersDomain,
        {
            dayFor: vi.fn().mockResolvedValue({ blocks }),
        } as unknown as DaysDomain,
        { now: () => now } as ClockService,
    );
    const habit = {
        id: 'h1',
        userId: 'u1',
        name: 'Quran',
        swatch: 'teal',
        block: 'before_asr',
        minutes: 60,
        position: 0,
        archivedAt: null,
    };

    beforeEach(() => {
        vi.clearAllMocks();
        habitsRepository.findOneActive.mockResolvedValue(habit);
        habitsRepository.createCheck.mockImplementation(
            async (_userId: string, check: object) => check,
        );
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
    });

    it('records a check after the window as late, and it still counts', async () => {
        now = new Date('2026-12-19T16:00:00.000Z');

        const result = await domain.check('u1', 'h1');

        expect(habitsRepository.createCheck.mock.calls[0][1].late).toBe(true);
        expect(result.status).toBe('late');
    });

    it('refuses a second check today with alreadyChecked', async () => {
        habitsRepository.createCheck.mockResolvedValue(null);

        await expect(domain.check('u1', 'h1')).rejects.toThrow(
            HabitsAlreadyCheckedException,
        );
    });

    it('answers notFound when the habit was archived between the read and the check', async () => {
        habitsRepository.createCheck.mockResolvedValue(null);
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

    it('gives a new habit the first swatch by default', async () => {
        habitsRepository.create.mockImplementation(
            async (_userId: string, values: object) => ({
                ...habit,
                ...values,
            }),
        );

        await domain.create('u1', {
            name: 'Walk',
            block: 'after_asr',
            minutes: 30,
        });

        expect(habitsRepository.create).toHaveBeenCalledWith('u1', {
            name: 'Walk',
            swatch: 'violet',
            block: 'after_asr',
            minutes: 30,
        });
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
