import { Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IPushSubscription,
    IPushSubscriptionInput,
    IReminderSettings,
    IReminderSettingsChange,
} from '@modules/reminders/interfaces/reminders.interface';
import type { IRemindersRepository } from '@modules/reminders/interfaces/reminders.repository.interface';
import { pushSubscriptionsTable } from '@modules/reminders/tables/reminders.push-subscriptions.table';
import { reminderSettingsTable } from '@modules/reminders/tables/reminders.reminder-settings.table';

@Injectable()
export class RemindersRepository implements IRemindersRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findSettings(userId: string): Promise<IReminderSettings | null> {
        const rows = await this.databaseService.client
            .select()
            .from(reminderSettingsTable)
            .where(eq(reminderSettingsTable.userId, userId))
            .limit(1);

        return rows[0] ?? null;
    }

    async insertDefaultSettings(userId: string): Promise<void> {
        await this.databaseService.client
            .insert(reminderSettingsTable)
            .values({ userId })
            .onConflictDoNothing();
    }

    async updateSettings(
        userId: string,
        changes: IReminderSettingsChange,
    ): Promise<IReminderSettings | null> {
        const rows = await this.databaseService.client
            .update(reminderSettingsTable)
            .set({ ...changes, updatedAt: sql`now()` })
            .where(eq(reminderSettingsTable.userId, userId))
            .returning();

        return rows[0] ?? null;
    }

    async upsertSubscription(
        userId: string,
        input: IPushSubscriptionInput,
    ): Promise<void> {
        await this.databaseService.client
            .insert(pushSubscriptionsTable)
            .values({ ...input, userId })
            .onConflictDoUpdate({
                target: pushSubscriptionsTable.endpoint,
                set: {
                    kind: input.kind,
                    p256dh: input.p256dh,
                    auth: input.auth,
                    userAgent: input.userAgent,
                    failedCount: 0,
                },
                // a device another account registered never changes hands: it is freed by that account's DELETE
                setWhere: eq(pushSubscriptionsTable.userId, userId),
            });
    }

    async deleteSubscription(
        userId: string,
        endpoint: string,
    ): Promise<boolean> {
        const rows = await this.databaseService.client
            .delete(pushSubscriptionsTable)
            .where(
                and(
                    eq(pushSubscriptionsTable.userId, userId),
                    eq(pushSubscriptionsTable.endpoint, endpoint),
                ),
            )
            .returning({ id: pushSubscriptionsTable.id });

        return rows.length > 0;
    }

    async findSubscriptionsByUserId(
        userId: string,
    ): Promise<IPushSubscription[]> {
        return this.databaseService.client
            .select()
            .from(pushSubscriptionsTable)
            .where(eq(pushSubscriptionsTable.userId, userId));
    }

    async markSubscriptionDelivered(id: string, at: Date): Promise<void> {
        await this.databaseService.client
            .update(pushSubscriptionsTable)
            .set({ failedCount: 0, lastSuccessAt: at })
            .where(eq(pushSubscriptionsTable.id, id));
    }

    async recordSubscriptionFailure(id: string): Promise<number> {
        const rows = await this.databaseService.client
            .update(pushSubscriptionsTable)
            .set({
                failedCount: sql`${pushSubscriptionsTable.failedCount} + 1`,
            })
            .where(eq(pushSubscriptionsTable.id, id))
            .returning({ failedCount: pushSubscriptionsTable.failedCount });

        return rows[0]?.failedCount ?? 0;
    }

    async deleteSubscriptionById(id: string): Promise<void> {
        await this.databaseService.client
            .delete(pushSubscriptionsTable)
            .where(eq(pushSubscriptionsTable.id, id));
    }
}
