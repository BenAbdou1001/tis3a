import { BLOCKS } from '@tis3a/contracts';
import { PrayerService } from '@common/prayer/services/prayer.service';
import type { BlocksDomain } from '@modules/blocks/domains/blocks.domain';
import { BlocksUtil } from '@modules/blocks/utils/blocks.util';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { DaysRangeTooLongException } from '@modules/days/exceptions/days.range-too-long.exception';
import { DaysUtil } from '@modules/days/utils/days.util';
import type { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersSettingsIncompleteException } from '@modules/users/exceptions/users.settings-incomplete.exception';

describe('DaysDomain', () => {
    const algiers = {
        lat: 36.75383,
        lng: 3.05885,
        timezone: 'Africa/Algiers',
        city: 'Algiers',
        countryCode: 'DZ',
    };
    const users = {
        requireLocation: vi.fn(),
        getOneById: vi.fn(),
    };
    const blocks = { getSettings: vi.fn() };
    const domain = new DaysDomain(
        users as unknown as UsersDomain,
        blocks as unknown as BlocksDomain,
        new PrayerService(),
        new DaysUtil(),
    );

    beforeEach(() => {
        vi.clearAllMocks();
        users.requireLocation.mockResolvedValue(algiers);
        users.getOneById.mockResolvedValue({
            settings: {
                calcMethod: 'isna',
                madhab: 'shafi',
                highLatRule: 'seventh_of_the_night',
            },
        });
        blocks.getSettings.mockResolvedValue(new BlocksUtil().defaults());
    });

    it('gives the five prayers and ten blocks of a date', async () => {
        const day = await domain.dayFor('u1', '2026-06-21');

        expect(day).toMatchObject({
            date: '2026-06-21',
            timezone: 'Africa/Algiers',
        });
        expect(day.blocks.map(block => block.name)).toEqual([...BLOCKS]);
        expect(day.times.minutes.fajr).toBeLessThan(day.times.minutes.dhuhr);
    });

    it('refuses a user without a location', async () => {
        users.requireLocation.mockRejectedValue(
            new UsersSettingsIncompleteException(),
        );

        await expect(domain.dayFor('u1', '2026-06-21')).rejects.toThrow(
            UsersSettingsIncompleteException,
        );
    });

    it('reads the user once for a 42-day range and refuses 43', async () => {
        const days = await domain.rangeFor('u1', '2026-01-01', '2026-02-11');

        expect(days).toHaveLength(42);
        expect(users.getOneById).toHaveBeenCalledTimes(1);
        expect(blocks.getSettings).toHaveBeenCalledTimes(1);
        await expect(
            domain.rangeFor('u1', '2026-01-01', '2026-02-12'),
        ).rejects.toThrow(DaysRangeTooLongException);
    });
});
