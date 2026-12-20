import type { IDatabaseTableRows } from '@common/database/interfaces/database.interface';
import { Injectable } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';
import { DatabaseService } from '@common/database/services/database.service';
import type { IPushPayload } from '@common/push/interfaces/push.interface';
import { PushService } from '@common/push/services/push.service';
import {
    RemindersMaxConsecutiveFailures,
    RemindersPushHosts,
} from '@modules/reminders/constants/reminders.constant';
import { RemindersSubscriptionInvalidException } from '@modules/reminders/exceptions/reminders.subscription-invalid.exception';
import type {
    IPushSubscription,
    IPushSubscriptionInput,
    IReminderSettings,
    IReminderSettingsChange,
} from '@modules/reminders/interfaces/reminders.interface';
import { RemindersRepository } from '@modules/reminders/repositories/reminders.repository';

@Injectable()
export class RemindersDomain {
    constructor(
        private readonly remindersRepository: RemindersRepository,
        private readonly pushService: PushService,
        private readonly clockService: ClockService,
        private readonly databaseService: DatabaseService,
    ) {}

    private isPushServiceUrl(endpoint: string): boolean {
        if (!URL.canParse(endpoint)) {
            return false;
        }
        const url = new URL(endpoint);
        const host = url.hostname.toLowerCase();

        return (
            url.protocol === 'https:' &&
            url.port === '' &&
            url.username === '' &&
            url.password === '' &&
            RemindersPushHosts.some(
                allowed => host === allowed || host.endsWith(`.${allowed}`),
            )
        );
    }

    private async requireSettings(userId: string): Promise<IReminderSettings> {
        const row = await this.remindersRepository.findSettings(userId);
        if (!row) {
            throw new Error(`reminder_settings row missing for ${userId}`);
        }

        return row;
    }

    private async deliver(
        subscription: IPushSubscription,
        payload: IPushPayload,
    ): Promise<IPushSubscription['kind'] | null> {
        const { id, kind, endpoint, p256dh, auth } = subscription;
        const result = await this.pushService.send(
            kind === 'webpush' && p256dh && auth
                ? { kind, endpoint, keys: { p256dh, auth } }
                : { kind: 'expo', token: endpoint },
            payload,
        );
        if (result === 'ok') {
            await this.remindersRepository.markSubscriptionDelivered(
                id,
                this.clockService.now(),
            );

            return kind;
        }
        if (result === 'gone') {
            await this.remindersRepository.deleteSubscriptionById(id);

            return null;
        }
        const failures =
            await this.remindersRepository.recordSubscriptionFailure(id);
        if (failures >= RemindersMaxConsecutiveFailures) {
            await this.remindersRepository.deleteSubscriptionById(id);
        }

        return null;
    }

    /** The row of the user; the defaults (off, five prayers on, 15 minutes) are created on the first read. */
    async getSettings(userId: string): Promise<IReminderSettings> {
        const existing = await this.remindersRepository.findSettings(userId);
        if (existing) {
            return existing;
        }
        await this.remindersRepository.insertDefaultSettings(userId);

        return this.requireSettings(userId);
    }

    /** Changes only the given columns; an empty change reads and returns the row. */
    async updateSettings(
        userId: string,
        changes: IReminderSettingsChange,
    ): Promise<IReminderSettings> {
        if (Object.keys(changes).length === 0) {
            return this.getSettings(userId);
        }
        const updated = await this.databaseService.withTransaction(async tx => {
            await this.remindersRepository.insertDefaultSettings(userId, tx);
            const row = await this.remindersRepository.updateSettings(
                userId,
                changes,
                tx,
            );
            // FR-04: the next plan run recreates them from the new settings
            await this.remindersRepository.deleteFutureScheduledDeliveries(
                userId,
                this.clockService.now(),
                tx,
            );

            return row;
        });

        return updated ?? this.requireSettings(userId);
    }

    /** Sets or clears the mute without touching the planned reminders: the send job skips the muted ones. */
    async setMutedUntil(
        userId: string,
        mutedUntil: Date | null,
    ): Promise<IReminderSettings> {
        await this.remindersRepository.insertDefaultSettings(userId);
        const row = await this.remindersRepository.updateSettings(userId, {
            mutedUntil,
        });

        return row ?? this.requireSettings(userId);
    }

    /** The server posts to the endpoint, so only https to a known push service is accepted (no SSRF). */
    async subscribe(
        userId: string,
        input: IPushSubscriptionInput,
    ): Promise<void> {
        if (
            input.kind === 'webpush' &&
            !this.isPushServiceUrl(input.endpoint)
        ) {
            throw new RemindersSubscriptionInvalidException();
        }
        await this.remindersRepository.upsertSubscription(userId, input);
    }

    /** Deletes the caller's own subscription; another user's endpoint is left alone and the answer is the same. */
    async unsubscribe(userId: string, endpoint: string): Promise<void> {
        await this.remindersRepository.deleteSubscription(userId, endpoint);
    }

    getVapidPublicKey(): string {
        return this.pushService.getPublicKey();
    }

    /**
     * Sends to every device of the user and returns the channels that accepted it, each once. A `gone` answer
     * deletes the device; a failure counts, and the fifth in a row deletes it too.
     */
    async notify(
        userId: string,
        payload: IPushPayload,
    ): Promise<IPushSubscription['kind'][]> {
        const subscriptions =
            await this.remindersRepository.findSubscriptionsByUserId(userId);
        const results = await Promise.all(
            subscriptions.map(subscription =>
                this.deliver(subscription, payload),
            ),
        );

        return [...new Set(results.filter(kind => kind !== null))];
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.remindersRepository.findAllForExport(userId);
    }
}
