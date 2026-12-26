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
                daysOff: [],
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

    it('moves a prayer and the blocks around it by the minutes of the mosque', async () => {
        const plain = await domain.dayFor('u1', '2026-06-21');
        const { settings } = await users.getOneById();
        users.getOneById.mockResolvedValue({
            settings: {
                ...settings,
                prayerOffsets: {
                    fajr: 0,
                    dhuhr: 5,
                    asr: 0,
                    maghrib: 0,
                    isha: 0,
                },
            },
        });

        const day = await domain.dayFor('u1', '2026-06-21');

        expect(day.times.minutes).toEqual({
            ...plain.times.minutes,
            dhuhr: plain.times.minutes.dhuhr + 5,
        });
        expect(day.blocks[3]?.startMinute).toBe(
            (plain.blocks[3]?.startMinute ?? 0) + 5,
        );
    });

    it('makes every block of a day off rest, and leaves the other days', async () => {
        const { settings } = await users.getOneById();
        // 4 = Friday.
        users.getOneById.mockResolvedValue({
            settings: { ...settings, daysOff: [4] },
        });

        const [thursday, friday] = await domain.rangeFor(
            'u1',
            '2026-06-18',
            '2026-06-19',
        );

        expect(friday?.blocks.every(({ type }) => type === 'rest')).toBe(true);
        expect(thursday?.blocks.some(({ type }) => type === 'focus')).toBe(
            true,
        );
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
