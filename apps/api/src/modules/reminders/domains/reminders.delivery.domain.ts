import { Injectable, Logger } from '@nestjs/common';
import type { OnApplicationBootstrap } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';
import { localDate } from '@common/clock/utils/clock.util';
import { WorkerService } from '@common/worker/services/worker.service';
import { DaysDomain } from '@modules/days/domains/days.domain';
import {
    RemindersMaxLeadMinutes,
    RemindersPlanIntervalSeconds,
    RemindersPlanPageSize,
    RemindersSendBatchSize,
    RemindersSendIntervalSeconds,
} from '@modules/reminders/constants/reminders.constant';
import { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import type {
    IReminderDelivery,
    IReminderDeliveryOutcome,
    IReminderDue,
    IReminderSettings,
} from '@modules/reminders/interfaces/reminders.interface';
import { RemindersRepository } from '@modules/reminders/repositories/reminders.repository';
import { RemindersUtil } from '@modules/reminders/utils/reminders.util';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';

/** The plan and send jobs (D-05: in-process on Postgres) and the banner's due reminder. */
@Injectable()
export class RemindersDeliveryDomain implements OnApplicationBootstrap {
    private readonly logger = new Logger(RemindersDeliveryDomain.name);

    constructor(
        private readonly remindersRepository: RemindersRepository,
        private readonly remindersDomain: RemindersDomain,
        private readonly usersDomain: UsersDomain,
        private readonly daysDomain: DaysDomain,
        private readonly workerService: WorkerService,
        private readonly clockService: ClockService,
        private readonly remindersUtil: RemindersUtil,
        private readonly sessionsDomain: SessionsDomain,
    ) {}

    private async planUser(
        settings: IReminderSettings,
        now: Date,
    ): Promise<number | null> {
        const { userId } = settings;
        const location = await this.usersDomain.findLocation(userId);
        if (!location) {
            return null;
        }
        const today = localDate(now, location.timezone);
        const tomorrow = this.remindersUtil.nextDate(today);
        const days = await this.daysDomain.rangeFor(userId, today, tomorrow);
        await this.remindersRepository.deleteScheduledOutside(
            userId,
            today,
            tomorrow,
        );

        return this.remindersRepository.upsertDeliveries(
            userId,
            this.remindersUtil.planDeliveries(settings, days, now),
        );
    }

    /** Re-reads the settings and the prayer time, so a change since the plan run is honoured. */
    private async deliver(
        row: IReminderDelivery,
    ): Promise<IReminderDeliveryOutcome> {
        try {
            const now = this.clockService.now();
            const settings = await this.remindersDomain.getSettings(row.userId);
            if (!settings.enabled || !settings[row.prayer]) {
                return { status: 'skipped', reason: 'disabled' };
            }
            if (!(await this.usersDomain.findLocation(row.userId))) {
                return { status: 'skipped', reason: 'no_location' };
            }
            const { times } = await this.daysDomain.dayFor(
                row.userId,
                row.localDate,
            );
            const prayerAt = times.instants[row.prayer];
            if (now >= prayerAt) {
                return { status: 'skipped', reason: 'passed' };
            }
            if (this.remindersUtil.isMuted(settings, prayerAt)) {
                return { status: 'skipped', reason: 'muted' };
            }
            // the prayer moved later since the plan run (a new location): wait for the new due time
            const dueAt = this.remindersUtil.dueAt(
                prayerAt,
                settings.leadMinutes,
            );
            if (dueAt > now) {
                return { status: 'scheduled', dueAt };
            }
            const channels = await this.remindersDomain.notify(
                row.userId,
                this.remindersUtil.payload(
                    row.prayer,
                    times.minutes[row.prayer],
                    await this.sessionsDomain.issueTimerActions(row.userId),
                ),
            );
            if (channels.length === 0) {
                return { status: 'failed', reason: 'no_device' };
            }

            return {
                status: 'sent',
                sentAt: this.clockService.now(),
                channel: channels.join(','),
            };
        } catch (error) {
            this.logger.warn(
                `reminders.send row ${row.id} failed: ${(error as Error).message}`,
            );

            return { status: 'failed', reason: 'error' };
        }
    }

    onApplicationBootstrap(): void {
        this.usersDomain.onPrayerTimesChanged(async userId => {
            await this.replan(userId);
        });
        this.workerService.registerIntervalJob(
            'reminders.plan',
            RemindersPlanIntervalSeconds,
            async () => {
                await this.plan();
            },
        );
        this.workerService.registerIntervalJob(
            'reminders.send',
            RemindersSendIntervalSeconds,
            async () => {
                await this.send();
            },
        );
    }

    /**
     * FR-04 for a new location or calculation: drops the user's future `scheduled` rows and plans them again at once,
     * without waiting for the next plan run. Returns how many rows it planned.
     */
    async replan(userId: string): Promise<number> {
        const now = this.clockService.now();
        await this.remindersRepository.deleteFutureScheduledDeliveries(
            userId,
            now,
        );
        const settings = await this.remindersDomain.getSettings(userId);
        if (!settings.enabled) {
            return 0;
        }

        return (await this.planUser(settings, now)) ?? 0;
    }

    /** Job `reminders.plan`: today's and tomorrow's reminders for every user with reminders on and a location. */
    async plan(): Promise<number> {
        const now = this.clockService.now();
        let planned = 0;
        let users = 0;
        let afterUserId: string | null = null;
        for (;;) {
            const page = await this.remindersRepository.findSettingsForPlanJob(
                afterUserId,
                RemindersPlanPageSize,
            );
            for (const settings of page) {
                try {
                    const written = await this.planUser(settings, now);
                    if (written !== null) {
                        planned += written;
                        users += 1;
                    }
                } catch (error) {
                    this.logger.warn(
                        `reminders.plan user ${settings.userId} failed: ${(error as Error).message}`,
                    );
                }
            }
            const last = page.at(-1);
            if (!last || page.length < RemindersPlanPageSize) {
                break;
            }
            afterUserId = last.userId;
        }
        this.logger.log(`reminders.plan users=${users} planned=${planned}`);

        return planned;
    }

    /**
     * Job `reminders.send`: claims the due rows (marked `sent` before any push, so a row is never sent twice, even
     * by two runs or after a crash), delivers them, then records each outcome. Returns how many rows it closed.
     */
    async send(): Promise<number> {
        const counts = { sent: 0, failed: 0, skipped: 0, scheduled: 0 };
        const delays: number[] = [];
        for (;;) {
            const rows = await this.remindersRepository.claimDueDeliveries(
                this.clockService.now(),
                RemindersSendBatchSize,
            );
            const outcomes = await Promise.all(
                rows.map(row => this.deliver(row)),
            );
            await Promise.all(
                rows.map((row, index) =>
                    this.remindersRepository.finishClaimedDelivery(
                        row.id,
                        outcomes[index],
                    ),
                ),
            );
            for (const [index, row] of rows.entries()) {
                const outcome = outcomes[index];
                counts[outcome.status] += 1;
                if (outcome.status === 'sent') {
                    delays.push(
                        (outcome.sentAt.getTime() - row.dueAt.getTime()) / 1000,
                    );
                }
            }
            if (rows.length < RemindersSendBatchSize) {
                break;
            }
        }
        const total =
            counts.sent + counts.failed + counts.skipped + counts.scheduled;
        if (total > 0) {
            const average =
                delays.reduce((sum, delay) => sum + delay, 0) /
                Math.max(1, delays.length);
            this.logger.log(
                `reminders.send sent=${counts.sent} failed=${counts.failed} skipped=${counts.skipped} rescheduled=${counts.scheduled} ` +
                    `delay_avg_s=${average.toFixed(1)} delay_max_s=${Math.max(0, ...delays).toFixed(1)}`,
            );
        }

        return total;
    }

    /** The reminder whose time has come and whose prayer has not started yet, or `null`. */
    async getDue(userId: string): Promise<IReminderDue | null> {
        const settings = await this.remindersDomain.getSettings(userId);
        const now = this.clockService.now();
        if (!settings.enabled) {
            return null;
        }
        const rows = await this.remindersRepository.findDueRowsBetween(
            userId,
            new Date(now.getTime() - RemindersMaxLeadMinutes * 60_000),
            now,
        );
        // the prayer time is read again: a row already due keeps the lead and location it was planned with
        for (const row of rows) {
            if (!settings[row.prayer]) {
                continue;
            }
            const { times } = await this.daysDomain.dayFor(
                userId,
                row.localDate,
            );
            const at = times.instants[row.prayer];
            if (at > now && !this.remindersUtil.isMuted(settings, at)) {
                return {
                    prayer: row.prayer,
                    at,
                    minutesTo: Math.ceil(
                        (at.getTime() - now.getTime()) / 60_000,
                    ),
                };
            }
        }

        return null;
    }

    /**
     * FR-04 (A2.9): silences every reminder until the next Fajr (today's when it is still ahead, else tomorrow's); that
     * Fajr's reminder is sent.
     */
    async muteToday(userId: string): Promise<IReminderSettings> {
        const { timezone } = await this.usersDomain.requireLocation(userId);
        const now = this.clockService.now();
        const today = localDate(now, timezone);
        let fajr = (await this.daysDomain.dayFor(userId, today)).times.instants
            .fajr;
        if (fajr <= now) {
            fajr = (
                await this.daysDomain.dayFor(
                    userId,
                    this.remindersUtil.nextDate(today),
                )
            ).times.instants.fajr;
        }

        return this.remindersDomain.setMutedUntil(userId, fajr);
    }

    /** FR-04 (A2.9): reminders not yet sent go out again. */
    async unmute(userId: string): Promise<IReminderSettings> {
        return this.remindersDomain.setMutedUntil(userId, null);
    }
}
