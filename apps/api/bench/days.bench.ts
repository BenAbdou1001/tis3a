// A1.10 micro-benchmark: a 7-day range must stay under 20 ms at p95. Run: pnpm --filter @tis3a/api exec vitest bench bench/days.bench.ts
import { bench, describe } from 'vitest';
import { PrayerService } from '@common/prayer/services/prayer.service';
import type { BlocksDomain } from '@modules/blocks/domains/blocks.domain';
import { BlocksUtil } from '@modules/blocks/utils/blocks.util';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { DaysUtil } from '@modules/days/utils/days.util';
import type { UsersDomain } from '@modules/users/domains/users.domain';

const users = {
    requireLocation: async () => ({
        lat: 36.75383,
        lng: 3.05885,
        timezone: 'Africa/Algiers',
        city: 'Algiers',
        countryCode: 'DZ',
    }),
    getOneById: async () => ({
        settings: {
            calcMethod: 'isna',
            madhab: 'shafi',
            highLatRule: 'seventh_of_the_night',
            daysOff: [],
        },
    }),
};
const blocks = { getSettings: async () => new BlocksUtil().defaults() };
const domain = new DaysDomain(
    users as unknown as UsersDomain,
    blocks as unknown as BlocksDomain,
    new PrayerService(),
    new DaysUtil(),
);

describe('DaysDomain.rangeFor (database reads stubbed)', () => {
    bench('7 days', async () => {
        await domain.rangeFor('u1', '2026-06-15', '2026-06-21');
    });
    bench('42 days', async () => {
        await domain.rangeFor('u1', '2026-01-01', '2026-02-11');
    });
});
