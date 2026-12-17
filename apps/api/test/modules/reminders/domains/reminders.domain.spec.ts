import type { ClockService } from '@common/clock/services/clock.service';
import type { DatabaseService } from '@common/database/services/database.service';
import type { PushService } from '@common/push/services/push.service';
import { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import { RemindersSubscriptionInvalidException } from '@modules/reminders/exceptions/reminders.subscription-invalid.exception';
import type { IPushSubscription } from '@modules/reminders/interfaces/reminders.interface';
import type { RemindersRepository } from '@modules/reminders/repositories/reminders.repository';

describe('RemindersDomain', () => {
    const repository = {
        findSettings: vi.fn(),
        insertDefaultSettings: vi.fn(),
        updateSettings: vi.fn(),
        upsertSubscription: vi.fn(),
        deleteSubscription: vi.fn(),
        findSubscriptionsByUserId: vi.fn(),
        markSubscriptionDelivered: vi.fn(),
        recordSubscriptionFailure: vi.fn(),
        deleteSubscriptionById: vi.fn(),
        deleteFutureScheduledDeliveries: vi.fn(),
    };
    const push = { send: vi.fn(), getPublicKey: vi.fn() };
    const now = new Date('2026-06-21T10:00:00Z');
    const domain = new RemindersDomain(
        repository as unknown as RemindersRepository,
        push as unknown as PushService,
        { now: () => now } as unknown as ClockService,
        {
            withTransaction: async (
                callback: (tx: unknown) => Promise<unknown>,
            ) => callback('tx'),
        } as unknown as DatabaseService,
    );
    const row = { userId: 'u1', enabled: false, leadMinutes: 15 };
    const device = (id: string, kind: 'webpush' | 'expo'): IPushSubscription =>
        ({
            id,
            userId: 'u1',
            kind,
            endpoint:
                kind === 'webpush'
                    ? `https://fcm.googleapis.com/fcm/send/${id}`
                    : `ExponentPushToken[${id}]`,
            p256dh: kind === 'webpush' ? 'p' : null,
            auth: kind === 'webpush' ? 'a' : null,
        }) as IPushSubscription;
    const payload = { title: 't', body: 'b' };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('creates the defaults on the first read, then reads them', async () => {
        repository.findSettings
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce(row);

        expect(await domain.getSettings('u1')).toBe(row);
        expect(repository.insertDefaultSettings).toHaveBeenCalledWith('u1');
    });

    it('does not write when the row exists', async () => {
        repository.findSettings.mockResolvedValue(row);

        await domain.getSettings('u1');

        expect(repository.insertDefaultSettings).not.toHaveBeenCalled();
    });

    it('updates after making sure the row exists, and reads on an empty change', async () => {
        repository.updateSettings.mockResolvedValue(row);

        expect(await domain.updateSettings('u1', { enabled: true })).toBe(row);
        expect(repository.insertDefaultSettings).toHaveBeenCalledWith(
            'u1',
            'tx',
        );
        expect(repository.updateSettings).toHaveBeenCalledWith(
            'u1',
            { enabled: true },
            'tx',
        );

        repository.findSettings.mockResolvedValue(row);
        await domain.updateSettings('u1', {});
        expect(repository.updateSettings).toHaveBeenCalledTimes(1);
    });

    it('deletes the future scheduled reminders on a change, not on an empty one (FR-04)', async () => {
        repository.updateSettings.mockResolvedValue(row);
        repository.findSettings.mockResolvedValue(row);

        await domain.updateSettings('u1', {});
        expect(
            repository.deleteFutureScheduledDeliveries,
        ).not.toHaveBeenCalled();

        await domain.updateSettings('u1', { leadMinutes: 5 });
        expect(repository.deleteFutureScheduledDeliveries).toHaveBeenCalledWith(
            'u1',
            now,
            'tx',
        );
    });

    it('refuses a web push endpoint that is not https, and stores the others', async () => {
        const base = { p256dh: 'p', auth: 'a', userAgent: null };

        await expect(
            domain.subscribe('u1', {
                ...base,
                kind: 'webpush',
                endpoint: 'http://fcm.googleapis.com/fcm/send/a',
            }),
        ).rejects.toThrow(RemindersSubscriptionInvalidException);
        expect(repository.upsertSubscription).not.toHaveBeenCalled();

        await domain.subscribe('u1', {
            ...base,
            kind: 'webpush',
            endpoint: 'https://fcm.googleapis.com/fcm/send/a',
        });
        await domain.subscribe('u1', {
            kind: 'expo',
            endpoint: 'ExponentPushToken[a]',
            p256dh: null,
            auth: null,
            userAgent: null,
        });
        expect(repository.upsertSubscription).toHaveBeenCalledTimes(2);
    });

    it.each([
        'https://evil.test/push',
        'https://fcm.googleapis.com.evil.test/a',
        'https://fcm.googleapis.com:8443/a',
        'https://user:pw@fcm.googleapis.com/a',
        'https://localhost/a',
    ])('refuses %s', async endpoint => {
        await expect(
            domain.subscribe('u1', {
                kind: 'webpush',
                endpoint,
                p256dh: 'p',
                auth: 'a',
                userAgent: null,
            }),
        ).rejects.toThrow(RemindersSubscriptionInvalidException);
    });

    it.each([
        'https://fcm.googleapis.com/fcm/send/a',
        'https://updates.push.services.mozilla.com/wpush/v2/a',
        'https://web.push.apple.com/a',
        'https://wns2-par02p.notify.windows.com/w/?token=a',
    ])('accepts %s', async endpoint => {
        await domain.subscribe('u1', {
            kind: 'webpush',
            endpoint,
            p256dh: 'p',
            auth: 'a',
            userAgent: null,
        });

        expect(repository.upsertSubscription).toHaveBeenCalled();
    });

    it('unsubscribes through the caller-scoped repository call', async () => {
        await domain.unsubscribe('u1', 'https://fcm.googleapis.com/fcm/send/a');

        expect(repository.deleteSubscription).toHaveBeenCalledWith(
            'u1',
            'https://fcm.googleapis.com/fcm/send/a',
        );
    });

    describe('notify', () => {
        it('marks an accepted device delivered', async () => {
            repository.findSubscriptionsByUserId.mockResolvedValue([
                device('a', 'webpush'),
            ]);
            push.send.mockResolvedValue('ok');

            expect(await domain.notify('u1', payload)).toEqual(['webpush']);
            expect(repository.markSubscriptionDelivered).toHaveBeenCalledWith(
                'a',
                now,
            );
        });

        it('sends each kind to the right target', async () => {
            repository.findSubscriptionsByUserId.mockResolvedValue([
                device('a', 'webpush'),
                device('b', 'expo'),
            ]);
            push.send.mockResolvedValue('ok');

            await domain.notify('u1', payload);

            expect(push.send).toHaveBeenCalledWith(
                {
                    kind: 'webpush',
                    endpoint: 'https://fcm.googleapis.com/fcm/send/a',
                    keys: { p256dh: 'p', auth: 'a' },
                },
                payload,
            );
            expect(push.send).toHaveBeenCalledWith(
                { kind: 'expo', token: 'ExponentPushToken[b]' },
                payload,
            );
        });

        it('deletes a device the push service reports gone', async () => {
            repository.findSubscriptionsByUserId.mockResolvedValue([
                device('a', 'webpush'),
            ]);
            push.send.mockResolvedValue('gone');

            expect(await domain.notify('u1', payload)).toEqual([]);
            expect(repository.deleteSubscriptionById).toHaveBeenCalledWith('a');
        });

        it('counts a failure and deletes the device on the fifth in a row', async () => {
            repository.findSubscriptionsByUserId.mockResolvedValue([
                device('a', 'webpush'),
            ]);
            push.send.mockResolvedValue('failed');

            repository.recordSubscriptionFailure.mockResolvedValueOnce(4);
            await domain.notify('u1', payload);
            expect(repository.deleteSubscriptionById).not.toHaveBeenCalled();

            repository.recordSubscriptionFailure.mockResolvedValueOnce(5);
            await domain.notify('u1', payload);
            expect(repository.deleteSubscriptionById).toHaveBeenCalledWith('a');
        });
    });
});
