import type { ClockService } from '@common/clock/services/clock.service';
import type { WorkerService } from '@common/worker/services/worker.service';
import type { DaysDomain } from '@modules/days/domains/days.domain';
import { RemindersDeliveryDomain } from '@modules/reminders/domains/reminders.delivery.domain';
import type { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import type { IReminderDelivery } from '@modules/reminders/interfaces/reminders.interface';
import type { RemindersRepository } from '@modules/reminders/repositories/reminders.repository';
import { RemindersUtil } from '@modules/reminders/utils/reminders.util';
import type { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import type { UsersDomain } from '@modules/users/domains/users.domain';

describe('RemindersDeliveryDomain', () => {
    const repository = {
        findSettingsForPlanJob: vi.fn(),
        upsertDeliveries: vi.fn(),
        deleteScheduledOutside: vi.fn(),
        claimDueDeliveries: vi.fn(),
        finishClaimedDelivery: vi.fn(),
        findDueRowsBetween: vi.fn(),
        deleteFutureScheduledDeliveries: vi.fn(),
    };
    const reminders = {
        getSettings: vi.fn(),
        notify: vi.fn(),
        setMutedUntil: vi.fn(),
    };
    const sessions = { issueTimerActions: vi.fn() };
    const users = {
        findLocation: vi.fn(),
        requireLocation: vi.fn(),
        onPrayerTimesChanged: vi.fn(),
    };
    const days = { rangeFor: vi.fn(), dayFor: vi.fn() };
    const worker = { registerIntervalJob: vi.fn() };
    let now = new Date('2026-06-21T11:50:00Z');
    const domain = new RemindersDeliveryDomain(
        repository as unknown as RemindersRepository,
        reminders as unknown as RemindersDomain,
        users as unknown as UsersDomain,
        days as unknown as DaysDomain,
        worker as unknown as WorkerService,
        { now: () => now } as unknown as ClockService,
        new RemindersUtil(),
        sessions as unknown as SessionsDomain,
    );
    const dhuhr = new Date('2026-06-21T12:00:00Z');
    const settings = {
        userId: 'u1',
        enabled: true,
        fajr: true,
        dhuhr: true,
        asr: true,
        maghrib: true,
        isha: true,
        leadMinutes: 15,
        mutedUntil: null as Date | null,
        updatedAt: now,
    };
    const day = {
        date: '2026-06-21',
        timezone: 'UTC',
        times: {
            instants: {
                fajr: new Date('2026-06-21T03:00:00Z'),
                dhuhr,
                asr: new Date('2026-06-21T15:30:00Z'),
                maghrib: new Date('2026-06-21T18:45:00Z'),
                isha: new Date('2026-06-21T20:10:00Z'),
            },
            minutes: {
                fajr: 180,
                dhuhr: 720,
                asr: 930,
                maghrib: 1125,
                isha: 1210,
            },
            adjusted: false,
        },
        blocks: [],
    };
    const row = {
        id: 'r1',
        userId: 'u1',
        localDate: '2026-06-21',
        prayer: 'dhuhr',
        dueAt: new Date('2026-06-21T11:45:00Z'),
        status: 'scheduled',
    } as IReminderDelivery;
    const sendOne = async () => {
        repository.claimDueDeliveries.mockResolvedValueOnce([row]);
        await domain.send();

        return repository.finishClaimedDelivery.mock.calls[0]?.[1];
    };

    beforeEach(() => {
        vi.clearAllMocks();
        now = new Date('2026-06-21T11:50:00Z');
        reminders.getSettings.mockResolvedValue(settings);
        days.dayFor.mockResolvedValue(day);
        reminders.notify.mockResolvedValue(['webpush', 'expo']);
        users.findLocation.mockResolvedValue({ timezone: 'UTC' });
        users.requireLocation.mockResolvedValue({ timezone: 'UTC' });
        sessions.issueTimerActions.mockResolvedValue(null);
    });

    it('registers the plan job every 10 minutes and the send job every 30 s', () => {
        domain.onApplicationBootstrap();

        expect(worker.registerIntervalJob).toHaveBeenCalledWith(
            'reminders.plan',
            600,
            expect.any(Function),
        );
        expect(worker.registerIntervalJob).toHaveBeenCalledWith(
            'reminders.send',
            30,
            expect.any(Function),
        );
    });

    it('subscribes to prayer-times changes and replans the user at once', async () => {
        domain.onApplicationBootstrap();
        const listener = users.onPrayerTimesChanged.mock.calls[0]?.[0] as (
            userId: string,
        ) => Promise<void>;
        days.rangeFor.mockResolvedValue([day]);
        repository.upsertDeliveries.mockResolvedValue(3);

        await listener('u1');

        expect(repository.deleteFutureScheduledDeliveries).toHaveBeenCalledWith(
            'u1',
            now,
        );
        expect(repository.upsertDeliveries).toHaveBeenCalledWith(
            'u1',
            expect.any(Array),
        );
    });

    it('replan only deletes when reminders are off', async () => {
        reminders.getSettings.mockResolvedValue({
            ...settings,
            enabled: false,
        });

        expect(await domain.replan('u1')).toBe(0);
        expect(repository.deleteFutureScheduledDeliveries).toHaveBeenCalled();
        expect(repository.upsertDeliveries).not.toHaveBeenCalled();
    });

    describe('plan', () => {
        it("plans today and tomorrow in the user's zone and skips users without a location", async () => {
            repository.findSettingsForPlanJob.mockResolvedValueOnce([
                settings,
                { ...settings, userId: 'u2' },
            ]);
            users.findLocation
                .mockResolvedValueOnce({ timezone: 'Pacific/Kiritimati' })
                .mockResolvedValueOnce(null);
            days.rangeFor.mockResolvedValue([day]);
            repository.upsertDeliveries.mockResolvedValue(4);

            expect(await domain.plan()).toBe(4);

            // 11:50 UTC is already the 22nd in Kiritimati (UTC+14)
            expect(days.rangeFor).toHaveBeenCalledWith(
                'u1',
                '2026-06-22',
                '2026-06-23',
            );
            expect(repository.deleteScheduledOutside).toHaveBeenCalledWith(
                'u1',
                '2026-06-22',
                '2026-06-23',
            );
            expect(repository.upsertDeliveries).toHaveBeenCalledTimes(1);
            expect(repository.upsertDeliveries.mock.calls[0]?.[0]).toBe('u1');
        });

        it('reads the users page by page', async () => {
            const page = Array.from({ length: 500 }, (_, i) => ({
                ...settings,
                userId: `u${String(i).padStart(3, '0')}`,
            }));
            repository.findSettingsForPlanJob
                .mockResolvedValueOnce(page)
                .mockResolvedValueOnce([]);
            users.findLocation.mockResolvedValue(null);

            await domain.plan();

            expect(repository.findSettingsForPlanJob).toHaveBeenNthCalledWith(
                2,
                'u499',
                500,
            );
        });
    });

    describe('send', () => {
        it('sends a due reminder and records the channels in the same transaction', async () => {
            expect(await sendOne()).toEqual({
                status: 'sent',
                sentAt: now,
                channel: 'webpush,expo',
            });
            expect(repository.claimDueDeliveries).toHaveBeenCalledWith(
                now,
                100,
            );
            expect(repository.finishClaimedDelivery).toHaveBeenCalledWith(
                'r1',
                expect.anything(),
            );
            expect(reminders.notify).toHaveBeenCalledWith('u1', {
                title: 'الظهر',
                body: 'الظهر 12:00',
                url: '/today',
            });
        });

        it('skips a reminder whose prayer time has passed', async () => {
            now = new Date(dhuhr.getTime() + 61_000);

            expect(await sendOne()).toEqual({
                status: 'skipped',
                reason: 'passed',
            });
            expect(reminders.notify).not.toHaveBeenCalled();
        });

        it('skips at the prayer time itself: never after it has come', async () => {
            now = dhuhr;

            expect(await sendOne()).toEqual({
                status: 'skipped',
                reason: 'passed',
            });
        });

        it('sends a 0-minute reminder before the prayer', async () => {
            reminders.getSettings.mockResolvedValue({
                ...settings,
                leadMinutes: 0,
            });
            now = new Date(dhuhr.getTime() - 20_000);

            expect((await sendOne())?.status).toBe('sent');
        });

        it('puts a row back to scheduled when the prayer moved later since the plan run', async () => {
            const later = new Date('2026-06-21T12:30:00Z');
            days.dayFor.mockResolvedValueOnce({
                ...day,
                times: {
                    ...day.times,
                    instants: { ...day.times.instants, dhuhr: later },
                },
            });

            expect(await sendOne()).toEqual({
                status: 'scheduled',
                dueAt: new Date('2026-06-21T12:15:00Z'),
            });
            expect(reminders.notify).not.toHaveBeenCalled();
        });

        it.each([
            ['reminders off', { enabled: false }, 'disabled'],
            ['the prayer off', { dhuhr: false }, 'disabled'],
            [
                'muted',
                { mutedUntil: new Date('2026-06-22T03:00:00Z') },
                'muted',
            ],
        ])('skips when %s', async (_, change, reason) => {
            reminders.getSettings.mockResolvedValue({ ...settings, ...change });

            expect(await sendOne()).toEqual({ status: 'skipped', reason });
            expect(reminders.notify).not.toHaveBeenCalled();
        });

        it('sends a prayer at or after the end of the mute, and skips one before it', async () => {
            reminders.getSettings.mockResolvedValue({
                ...settings,
                mutedUntil: dhuhr,
            });
            expect((await sendOne())?.status).toBe('sent');

            repository.finishClaimedDelivery.mockClear();
            reminders.getSettings.mockResolvedValue({
                ...settings,
                mutedUntil: new Date(dhuhr.getTime() + 1),
            });
            expect(await sendOne()).toEqual({
                status: 'skipped',
                reason: 'muted',
            });
        });

        it('adds pause and stop with their tokens while a timer runs, and nothing otherwise', async () => {
            await sendOne();
            expect(reminders.notify.mock.calls[0]?.[1]).not.toHaveProperty(
                'actions',
            );

            const actionTokens = { pause: 'pause.p', stop: 'stop.s' };
            sessions.issueTimerActions.mockResolvedValueOnce(actionTokens);
            await sendOne();
            expect(sessions.issueTimerActions).toHaveBeenCalledWith('u1');
            expect(reminders.notify.mock.calls[1]?.[1]).toMatchObject({
                actions: ['pause', 'stop'],
                actionTokens,
            });
        });

        it('marks failed when no device accepted it, or on an error', async () => {
            reminders.notify.mockResolvedValueOnce([]);
            expect(await sendOne()).toEqual({
                status: 'failed',
                reason: 'no_device',
            });

            repository.finishClaimedDelivery.mockClear();
            reminders.notify.mockRejectedValueOnce(new Error('boom'));
            expect(await sendOne()).toEqual({
                status: 'failed',
                reason: 'error',
            });
        });

        it('skips when the location is gone', async () => {
            users.findLocation.mockResolvedValueOnce(null);

            expect(await sendOne()).toEqual({
                status: 'skipped',
                reason: 'no_location',
            });
        });

        it('takes another batch while batches come back full', async () => {
            repository.claimDueDeliveries
                .mockResolvedValueOnce(
                    Array.from({ length: 100 }, (_, i) => ({
                        ...row,
                        id: `r${i}`,
                    })),
                )
                .mockResolvedValueOnce([row]);

            expect(await domain.send()).toBe(101);
            expect(repository.claimDueDeliveries).toHaveBeenCalledTimes(2);
        });
    });

    describe('getDue', () => {
        it('returns the prayer whose reminder time has come, with the minutes left', async () => {
            repository.findDueRowsBetween.mockResolvedValue([
                {
                    ...row,
                    prayer: 'fajr',
                    dueAt: new Date('2026-06-21T02:45:00Z'),
                },
                row,
            ]);

            expect(await domain.getDue('u1')).toEqual({
                prayer: 'dhuhr',
                at: dhuhr,
                minutesTo: 10,
            });
            expect(repository.findDueRowsBetween).toHaveBeenCalledWith(
                'u1',
                new Date('2026-06-21T11:20:00Z'),
                now,
            );
        });

        it("reads the prayer time again rather than trusting the row's lead", async () => {
            repository.findDueRowsBetween.mockResolvedValue([
                { ...row, dueAt: new Date('2026-06-21T11:25:00Z') },
            ]);

            expect((await domain.getDue('u1'))?.at).toEqual(dhuhr);
        });

        it('returns null when reminders are off, muted, or nothing is due', async () => {
            repository.findDueRowsBetween.mockResolvedValue([]);
            expect(await domain.getDue('u1')).toBeNull();

            repository.findDueRowsBetween.mockResolvedValue([row]);
            reminders.getSettings.mockResolvedValueOnce({
                ...settings,
                enabled: false,
            });
            expect(await domain.getDue('u1')).toBeNull();

            reminders.getSettings.mockResolvedValueOnce({
                ...settings,
                mutedUntil: new Date('2026-06-21T13:00:00Z'),
            });
            expect(await domain.getDue('u1')).toBeNull();
        });
    });

    describe('mute', () => {
        it("mutes until today's Fajr while it is ahead, else tomorrow's", async () => {
            const tomorrowFajr = new Date('2026-06-22T03:00:00Z');
            days.dayFor.mockImplementation(async (_u, date: string) =>
                date === '2026-06-21'
                    ? day
                    : {
                          ...day,
                          times: {
                              ...day.times,
                              instants: {
                                  ...day.times.instants,
                                  fajr: tomorrowFajr,
                              },
                          },
                      },
            );

            await domain.muteToday('u1');
            expect(reminders.setMutedUntil).toHaveBeenLastCalledWith(
                'u1',
                tomorrowFajr,
            );

            now = new Date('2026-06-21T01:00:00Z');
            await domain.muteToday('u1');
            expect(reminders.setMutedUntil).toHaveBeenLastCalledWith(
                'u1',
                day.times.instants.fajr,
            );
        });

        it('unmutes by clearing the mute', async () => {
            await domain.unmute('u1');

            expect(reminders.setMutedUntil).toHaveBeenCalledWith('u1', null);
        });
    });
});
