import type { AnalyticsService } from '@common/analytics/services/analytics.service';
import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import { AccountDomain } from '@modules/account/domains/account.domain';
import { AccountConfirmationMismatchException } from '@modules/account/exceptions/account.confirmation-mismatch.exception';
import type { AreasDomain } from '@modules/areas/domains/areas.domain';
import type { BlocksDomain } from '@modules/blocks/domains/blocks.domain';
import type { ClosesDomain } from '@modules/closes/domains/closes.domain';
import type { DaypartsDomain } from '@modules/dayparts/domains/dayparts.domain';
import type { HabitsDomain } from '@modules/habits/domains/habits.domain';
import type { NotesDomain } from '@modules/notes/domains/notes.domain';
import type { PlansDomain } from '@modules/plans/domains/plans.domain';
import type { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import type { ReviewsDomain } from '@modules/reviews/domains/reviews.domain';
import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('AccountDomain', () => {
    const owner = (table: string) => ({
        deleteAll: vi.fn(),
        exportOf: vi.fn().mockResolvedValue({ [table]: [{ userId: 'u1' }] }),
    });
    const users = {
        ...owner('users'),
        deleteAccount: vi.fn(),
        restartOnboarding: vi.fn(),
    };
    const tx = {};
    const database = {
        withTransaction: vi.fn((run: (tx: object) => Promise<void>) => run(tx)),
    };
    const others = [
        'block_settings',
        'reminder_settings',
        'areas',
        'tasks',
        'notes',
        'weekly_plans',
        'dayparts',
        'sessions',
        'weekly_reviews',
        'habits',
        'daily_closes',
    ].map(owner);
    const analytics = { forget: vi.fn() };
    const clock = { now: () => new Date('2026-12-19T23:30:00.000Z') };
    const [
        blocks,
        reminders,
        areas,
        tasks,
        notes,
        plans,
        dayparts,
        sessions,
        reviews,
        habits,
        closes,
    ] = others;
    const domain = new AccountDomain(
        users as unknown as UsersDomain,
        blocks as unknown as BlocksDomain,
        reminders as unknown as RemindersDomain,
        areas as unknown as AreasDomain,
        tasks as unknown as TasksDomain,
        notes as unknown as NotesDomain,
        plans as unknown as PlansDomain,
        dayparts as unknown as DaypartsDomain,
        sessions as unknown as SessionsDomain,
        reviews as unknown as ReviewsDomain,
        habits as unknown as HabitsDomain,
        closes as unknown as ClosesDomain,
        database as unknown as DatabaseService,
        analytics as unknown as AnalyticsService,
        clock as unknown as ClockService,
    );

    beforeEach(() => {
        users.deleteAccount.mockReset();
        analytics.forget.mockReset();
    });

    it('merges the tables of every owning module for the user, dated by the clock', async () => {
        const result = await domain.exportOf('u1');

        expect(result.date).toBe('2026-12-19');
        expect(Object.keys(result.tables)).toHaveLength(12);
        for (const module of [users, ...others]) {
            expect(module.exportOf).toHaveBeenCalledWith('u1');
        }
    });

    it('refuses a wrong phrase and deletes nothing', async () => {
        await expect(domain.delete('u1', 'delete')).rejects.toThrow(
            AccountConfirmationMismatchException,
        );
        expect(users.deleteAccount).not.toHaveBeenCalled();
        expect(analytics.forget).not.toHaveBeenCalled();
    });

    it('starts fresh in one transaction, and only with the phrase', async () => {
        await expect(domain.startFresh('u1', 'delete')).rejects.toThrow(
            AccountConfirmationMismatchException,
        );
        expect(database.withTransaction).not.toHaveBeenCalled();

        await domain.startFresh('u1', 'احذف');
        for (const module of [plans, areas, notes, dayparts, habits, closes]) {
            expect(module?.deleteAll).toHaveBeenCalledWith('u1', tx);
        }
        expect(users.restartOnboarding).toHaveBeenCalledWith('u1', tx);
        expect(users.deleteAccount).not.toHaveBeenCalled();
    });

    it('deletes the user, then asks analytics to forget them', async () => {
        await domain.delete('u1', 'احذف');

        expect(users.deleteAccount).toHaveBeenCalledWith('u1');
        expect(analytics.forget).toHaveBeenCalledWith('u1');
        expect(users.deleteAccount.mock.invocationCallOrder[0]).toBeLessThan(
            analytics.forget.mock.invocationCallOrder[0] ?? 0,
        );
    });
});
