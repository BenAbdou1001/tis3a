import type { ClockService } from '@common/clock/services/clock.service';
import type { PrayerService } from '@common/prayer/services/prayer.service';
import { ClosesDomain } from '@modules/closes/domains/closes.domain';
import { ClosesAlreadyClosedException } from '@modules/closes/exceptions/closes.already-closed.exception';
import { ClosesLockedException } from '@modules/closes/exceptions/closes.locked.exception';
import { ClosesNotFoundException } from '@modules/closes/exceptions/closes.not-found.exception';
import { ClosesTooEarlyException } from '@modules/closes/exceptions/closes.too-early.exception';
import type { ClosesRepository } from '@modules/closes/repositories/closes.repository';
import { ClosesUtil } from '@modules/closes/utils/closes.util';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import type { HabitsDomain } from '@modules/habits/domains/habits.domain';
import type { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('ClosesDomain', () => {
    const isha = new Date('2026-12-19T17:40:00.000Z');
    const nextIsha = new Date('2026-12-20T17:40:00.000Z');
    let now = new Date('2026-12-19T20:00:00.000Z');
    const closesRepository = {
        findOneById: vi.fn(),
        findOneByDate: vi.fn(),
        create: vi.fn(),
        undo: vi.fn(),
    };
    const daysDomain = {
        rangeFor: vi.fn(async () => [
            { date: '2026-12-19', times: { instants: { isha } } },
            { date: '2026-12-20', times: { instants: { isha: nextIsha } } },
        ]),
    };
    const domain = new ClosesDomain(
        closesRepository as unknown as ClosesRepository,
        new ClosesUtil(),
        {} as UsersDomain,
        daysDomain as unknown as DaysDomain,
        {} as SessionsDomain,
        {} as TasksDomain,
        {} as HabitsDomain,
        {} as PlansDomain,
        new PlansUtil(),
        new TasksUtil(),
        {} as PrayerService,
        { now: () => now } as ClockService,
    );
    const body = { date: '2026-12-19', mode: 'quiet' as const };

    beforeEach(() => {
        vi.clearAllMocks();
        now = new Date('2026-12-19T20:00:00.000Z');
    });

    it('refuses to close before Isha', async () => {
        now = new Date('2026-12-19T17:39:00.000Z');

        await expect(domain.create('u1', body)).rejects.toThrow(
            ClosesTooEarlyException,
        );
        await expect(domain.preview('u1', '2026-12-19')).rejects.toThrow(
            ClosesTooEarlyException,
        );
    });

    it("refuses to close from the next day's Isha", async () => {
        now = nextIsha;

        await expect(domain.create('u1', body)).rejects.toThrow(
            ClosesLockedException,
        );
    });

    it("closes the day, locked at the next day's Isha, an empty note stored as none", async () => {
        now = new Date('2026-12-20T17:39:00.000Z');
        closesRepository.create.mockResolvedValue({ id: 'c1' });

        await domain.create('u1', { ...body, note: '' });

        expect(closesRepository.create).toHaveBeenCalledWith('u1', {
            localDate: '2026-12-19',
            mode: 'quiet',
            note: null,
            locksAt: nextIsha,
        });
    });

    it('refuses a second close of the day', async () => {
        closesRepository.create.mockResolvedValue(null);

        await expect(domain.create('u1', body)).rejects.toThrow(
            ClosesAlreadyClosedException,
        );
    });

    it("undoes a close before it locks, only the user's own", async () => {
        closesRepository.findOneById.mockResolvedValue({ locksAt: nextIsha });

        await domain.undo('u1', 'c1');

        expect(closesRepository.findOneById).toHaveBeenCalledWith('u1', 'c1');
        expect(closesRepository.undo).toHaveBeenCalledWith('u1', 'c1', now);
    });

    it('refuses to undo a locked close or one that is not found', async () => {
        now = nextIsha;
        closesRepository.findOneById.mockResolvedValueOnce({
            locksAt: nextIsha,
        });
        await expect(domain.undo('u1', 'c1')).rejects.toThrow(
            ClosesLockedException,
        );

        closesRepository.findOneById.mockResolvedValueOnce(null);
        await expect(domain.undo('u1', 'c1')).rejects.toThrow(
            ClosesNotFoundException,
        );
        expect(closesRepository.undo).not.toHaveBeenCalled();
    });
});
