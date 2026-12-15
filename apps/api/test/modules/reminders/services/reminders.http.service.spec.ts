import type { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import { RemindersHttpService } from '@modules/reminders/services/reminders.http.service';
import { RemindersUtil } from '@modules/reminders/utils/reminders.util';

describe('RemindersHttpService', () => {
    const domain = {
        getSettings: vi.fn(),
        updateSettings: vi.fn(),
        subscribe: vi.fn(),
        unsubscribe: vi.fn(),
        getVapidPublicKey: vi.fn(),
    };
    const service = new RemindersHttpService(
        domain as unknown as RemindersDomain,
        new RemindersUtil(),
    );
    const row = {
        userId: 'u1',
        enabled: true,
        fajr: true,
        dhuhr: true,
        asr: false,
        maghrib: true,
        isha: true,
        leadMinutes: 5,
        mutedUntil: null,
        updatedAt: new Date(),
    };

    it('maps the settings row and leaves out the owner and timestamps', async () => {
        domain.getSettings.mockResolvedValue(row);

        expect(await service.getSettings('u1')).toEqual({
            data: {
                enabled: true,
                prayers: {
                    fajr: true,
                    dhuhr: true,
                    asr: false,
                    maghrib: true,
                    isha: true,
                },
                leadMinutes: 5,
            },
        });
    });

    it('passes the flattened change to the domain', async () => {
        domain.updateSettings.mockResolvedValue(row);

        await service.updateSettings('u1', { prayers: { asr: false } });

        expect(domain.updateSettings).toHaveBeenCalledWith('u1', {
            asr: false,
        });
    });

    it('stores the user agent with a subscription and removes by endpoint', async () => {
        await service.subscribe(
            'u1',
            { kind: 'expo', token: 'ExponentPushToken[a]' },
            'agent',
        );
        await service.unsubscribe('u1', { endpoint: 'ExponentPushToken[a]' });

        expect(domain.subscribe).toHaveBeenCalledWith('u1', {
            kind: 'expo',
            endpoint: 'ExponentPushToken[a]',
            p256dh: null,
            auth: null,
            userAgent: 'agent',
        });
        expect(domain.unsubscribe).toHaveBeenCalledWith(
            'u1',
            'ExponentPushToken[a]',
        );
    });

    it('wraps the VAPID key', () => {
        domain.getVapidPublicKey.mockReturnValue('pub');

        expect(service.getVapidKey()).toEqual({ data: { publicKey: 'pub' } });
    });
});
