import { Injectable } from '@nestjs/common';
import type { Block, BlockType } from '@tis3a/contracts';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { blocksForDay } from '@common/prayer/utils/prayer.blocks.util';
import { weekdayOf } from '@common/prayer/utils/prayer.week.util';
import { BlocksDomain } from '@modules/blocks/domains/blocks.domain';
import { DaysRangeMaxDays } from '@modules/days/constants/days.constant';
import { DaysRangeTooLongException } from '@modules/days/exceptions/days.range-too-long.exception';
import type { IDay } from '@modules/days/interfaces/days.interface';
import { DaysUtil } from '@modules/days/utils/days.util';
import { UsersDomain } from '@modules/users/domains/users.domain';

/** Composes the user's settings, their block layout and the prayer engine. Pure computation, no storage. */
@Injectable()
export class DaysDomain {
    constructor(
        private readonly usersDomain: UsersDomain,
        private readonly blocksDomain: BlocksDomain,
        private readonly prayerService: PrayerService,
        private readonly daysUtil: DaysUtil,
    ) {}

    private async dayBuilder(userId: string): Promise<(date: string) => IDay> {
        const { timezone, lat, lng } =
            await this.usersDomain.requireLocation(userId);
        const { settings } = await this.usersDomain.getOneById(userId);
        const rows = await this.blocksDomain.getSettings(userId);
        const types = Object.fromEntries(
            rows.map(({ block, type }) => [block, type]),
        ) as Record<Block, BlockType>;

        return date => {
            const times = this.prayerService.times({
                lat,
                lng,
                date,
                timezone,
                method: settings.calcMethod,
                madhab: settings.madhab,
                highLatRule: settings.highLatRule,
                offsets: settings.prayerOffsets,
            });
            const weekday = weekdayOf(date);
            const off = weekday !== null && settings.daysOff.includes(weekday);

            return {
                date,
                timezone,
                times,
                blocks: blocksForDay(times.minutes, types).map(block =>
                    off ? { ...block, type: 'rest' } : block,
                ),
            };
        };
    }

    /** The user's prayers and ten blocks for a local date (`YYYY-MM-DD`). Needs a saved location. */
    async dayFor(userId: string, date: string): Promise<IDay> {
        return (await this.dayBuilder(userId))(date);
    }

    /** `dayFor` for every date from `from` to `to`, at most 42 days; the user is read once. */
    async rangeFor(userId: string, from: string, to: string): Promise<IDay[]> {
        if (this.daysUtil.countDays(from, to) > DaysRangeMaxDays) {
            throw new DaysRangeTooLongException();
        }

        return this.daysFor(userId, this.daysUtil.datesBetween(from, to));
    }

    /** `dayFor` for each of `dates`, with no limit (callers bound them); the user is read once. */
    async daysFor(userId: string, dates: string[]): Promise<IDay[]> {
        return dates.map(await this.dayBuilder(userId));
    }
}
