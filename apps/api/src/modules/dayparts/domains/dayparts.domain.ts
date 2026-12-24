import { Injectable } from '@nestjs/common';
import type { Block, DayPartDto } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate, localMinute } from '@common/clock/utils/clock.util';
import type { IDatabaseTableRows } from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPrayerBlock } from '@common/prayer/interfaces/prayer.interface';
import { PrayerService } from '@common/prayer/services/prayer.service';
import { calendarOf } from '@common/prayer/utils/prayer.week.util';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { DaypartsNotFoundException } from '@modules/dayparts/exceptions/dayparts.not-found.exception';
import { DaypartsOverException } from '@modules/dayparts/exceptions/dayparts.over.exception';
import type { IDayparts } from '@modules/dayparts/interfaces/dayparts.interface';
import { DaypartsRepository } from '@modules/dayparts/repositories/dayparts.repository';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';

/**
 * How the user divides the blocks of today between areas and rest. An exception of that day: the usual Focus/Rest
 * choice, the plan and the other blocks stay as they are, and no timer is started or stopped by it.
 */
@Injectable()
export class DaypartsDomain {
    constructor(
        private readonly daypartsRepository: DaypartsRepository,
        private readonly daypartsUtil: DaypartsUtil,
        private readonly usersDomain: UsersDomain,
        private readonly areasDomain: AreasDomain,
        private readonly daysDomain: DaysDomain,
        private readonly plansDomain: PlansDomain,
        private readonly prayerService: PrayerService,
        private readonly databaseService: DatabaseService,
        private readonly clockService: ClockService,
    ) {}

    private async now(
        userId: string,
    ): Promise<{ date: string; minute: number }> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const at = this.clockService.now();

        return {
            date: localDate(at, timezone),
            minute: localMinute(at, timezone),
        };
    }

    /** The area the week plan gives the block that day, `null` without a plan or in own mode. */
    private async suggestedArea(
        userId: string,
        date: string,
        block: Block,
    ): Promise<string | null> {
        const { settings } = await this.usersDomain.getOneById(userId);
        const { start } = this.prayerService.weekOf(date, calendarOf(settings));
        if (!(await this.plansDomain.getWeek(userId, start))) {
            return null;
        }
        const { days } = await this.plansDomain.getSchedule(userId, start);

        return (
            days.find(({ day }) => day.date === date)?.owners.get(block) ?? null
        );
    }

    /** The blocks the user divided on a local date (`YYYY-MM-DD`). */
    async getByDate(userId: string, date: string): Promise<IDayparts[]> {
        return this.daypartsRepository.findByDate(userId, date);
    }

    /**
     * Divides a block of today. The parts start with the block, or now when it is already running; the first save fixes
     * that start and keeps what was suggested.
     */
    async update(
        userId: string,
        name: Block,
        parts: DayPartDto[],
    ): Promise<IDayparts> {
        const { date, minute } = await this.now(userId);
        const day = await this.daysDomain.dayFor(userId, date);
        const block = day.blocks.find(
            (candidate): candidate is IPrayerBlock =>
                candidate.name === name && candidate.exists,
        );
        if (!block) {
            throw new DaypartsNotFoundException();
        }
        if (block.endMinute <= minute) {
            throw new DaypartsOverException();
        }
        const suggestedAreaId = await this.suggestedArea(userId, date, name);

        return this.databaseService.withTransaction(async tx => {
            const areaIds = new Set(
                parts.flatMap(({ areaId }) => (areaId ? [areaId] : [])),
            );
            for (const areaId of [...areaIds].toSorted()) {
                await this.areasDomain.holdActive(userId, areaId, tx);
            }
            const areas = await this.areasDomain.getList(userId, tx);
            if ([...areaIds].some(id => !areas.some(area => area.id === id))) {
                throw new DaypartsNotFoundException();
            }
            const saved = await this.daypartsRepository.findByDate(
                userId,
                date,
                tx,
            );
            const startMinute =
                saved.find(row => row.block === name)?.startMinute ??
                Math.max(block.startMinute, minute);

            return this.daypartsRepository.save(
                {
                    userId,
                    localDate: date,
                    block: name,
                    startMinute,
                    parts: this.daypartsUtil.fit(
                        parts,
                        block.endMinute - startMinute,
                    ),
                    suggestedType: block.type,
                    suggestedAreaId,
                },
                tx,
            );
        });
    }

    /** Brings the plan's suggestion of today back; nothing to do for a block never divided. */
    async delete(userId: string, block: Block): Promise<void> {
        const { date } = await this.now(userId);
        await this.daypartsRepository.delete({
            userId,
            localDate: date,
            block,
        });
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.daypartsRepository.findAllForExport(userId);
    }
}
