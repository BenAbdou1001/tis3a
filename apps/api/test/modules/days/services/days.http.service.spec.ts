import type { DaysDomain } from '@modules/days/domains/days.domain';
import { DaysHttpService } from '@modules/days/services/days.http.service';
import { DaysUtil } from '@modules/days/utils/days.util';

describe('DaysHttpService', () => {
    const domain = { dayFor: vi.fn(), rangeFor: vi.fn() };
    const service = new DaysHttpService(
        domain as unknown as DaysDomain,
        new DaysUtil(),
    );
    const day = (date: string) => ({
        date,
        timezone: 'Africa/Algiers',
        times: {
            instants: Object.fromEntries(
                ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(name => [
                    name,
                    new Date('2026-06-21T12:00:00Z'),
                ]),
            ),
            minutes: {
                fajr: 239,
                dhuhr: 770,
                asr: 1001,
                maghrib: 1210,
                isha: 1300,
            },
            adjusted: true,
        },
        blocks: [],
    });

    it('maps one day and passes the signed-in user to the domain', async () => {
        domain.dayFor.mockResolvedValue(day('2026-06-21'));

        const result = await service.get('u1', { date: '2026-06-21' });

        expect(domain.dayFor).toHaveBeenCalledWith('u1', '2026-06-21');
        expect(result.data).toMatchObject({
            date: '2026-06-21',
            adjusted: true,
            blocks: [],
        });
        expect(result.data.prayers).toHaveLength(5);
    });

    it('maps every day of a range', async () => {
        domain.rangeFor.mockResolvedValue([
            day('2026-06-20'),
            day('2026-06-21'),
        ]);

        const result = await service.range('u1', {
            from: '2026-06-20',
            to: '2026-06-21',
        });

        expect(domain.rangeFor).toHaveBeenCalledWith(
            'u1',
            '2026-06-20',
            '2026-06-21',
        );
        expect(result.data.map(d => d.date)).toEqual([
            '2026-06-20',
            '2026-06-21',
        ]);
    });
});
