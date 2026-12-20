import { Injectable } from '@nestjs/common';
import {
    and,
    asc,
    eq,
    gt,
    gte,
    inArray,
    isNull,
    lt,
    lte,
    ne,
    or,
    sql,
} from 'drizzle-orm';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import type {
    IPushSubscription,
    IReminderDelivery,
    IReminderDeliveryOutcome,
    IReminderDeliveryPlan,
    IPushSubscriptionInput,
    IReminderSettings,
    IReminderSettingsChange,
} from '@modules/reminders/interfaces/reminders.interface';
import type { IRemindersRepository } from '@modules/reminders/interfaces/reminders.repository.interface';
import { pushSubscriptionsTable } from '@modules/reminders/tables/reminders.push-subscriptions.table';
import { reminderDeliveriesTable } from '@modules/reminders/tables/reminders.reminder-deliveries.table';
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

    async insertDefaultSettings(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await (tx ?? this.databaseService.client)
            .insert(reminderSettingsTable)
            .values({ userId })
            .onConflictDoNothing();
    }

    async updateSettings(
        userId: string,
        changes: IReminderSettingsChange,
        tx?: IDatabaseTransactionClient,
    ): Promise<IReminderSettings | null> {
        const rows = await (tx ?? this.databaseService.client)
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

    async findSettingsForPlanJob(
        afterUserId: string | null,
        limit: number,
    ): Promise<IReminderSettings[]> {
        return this.databaseService.client
            .select()
            .from(reminderSettingsTable)
            .where(
                and(
                    eq(reminderSettingsTable.enabled, true),
                    afterUserId === null
                        ? undefined
                        : gt(reminderSettingsTable.userId, afterUserId),
                ),
            )
            .orderBy(asc(reminderSettingsTable.userId))
            .limit(limit);
    }

    async upsertDeliveries(
        userId: string,
        plans: IReminderDeliveryPlan[],
    ): Promise<number> {
        if (plans.length === 0) {
            return 0;
        }
        const rows = await this.databaseService.client
            .insert(reminderDeliveriesTable)
            .values(plans.map(plan => ({ ...plan, userId })))
            .onConflictDoUpdate({
                target: [
                    reminderDeliveriesTable.userId,
                    reminderDeliveriesTable.localDate,
                    reminderDeliveriesTable.prayer,
                ],
                set: { dueAt: sql`excluded.due_at` },
                // a sent, failed or skipped reminder is final: the unique row is what keeps it once-only
                setWhere: and(
                    eq(reminderDeliveriesTable.userId, userId),
                    eq(reminderDeliveriesTable.status, 'scheduled'),
                ),
            })
            // xmax = 0 only on a row this statement inserted
            .returning({ inserted: sql<boolean>`xmax = 0` });

        return rows.filter(({ inserted }) => inserted).length;
    }

    async deleteFutureScheduledDeliveries(
        userId: string,
        now: Date,
        tx?: IDatabaseTransactionClient,
    ): Promise<number> {
        const rows = await (tx ?? this.databaseService.client)
            .delete(reminderDeliveriesTable)
            .where(
                and(
                    eq(reminderDeliveriesTable.userId, userId),
                    eq(reminderDeliveriesTable.status, 'scheduled'),
                    gt(reminderDeliveriesTable.dueAt, now),
                ),
            )
            .returning({ id: reminderDeliveriesTable.id });

        return rows.length;
    }

    async claimDueDeliveries(
        now: Date,
        limit: number,
    ): Promise<IReminderDelivery[]> {
        const due = this.databaseService.client
            .select({ id: reminderDeliveriesTable.id })
            .from(reminderDeliveriesTable)
            .where(
                and(
                    eq(reminderDeliveriesTable.status, 'scheduled'),
                    lte(reminderDeliveriesTable.dueAt, now),
                ),
            )
            .orderBy(asc(reminderDeliveriesTable.dueAt))
            .limit(limit)
            .for('update', { skipLocked: true });

        return this.databaseService.client
            .update(reminderDeliveriesTable)
            .set({ status: 'sent', sentAt: now })
            .where(inArray(reminderDeliveriesTable.id, due))
            .returning();
    }

    async finishClaimedDelivery(
        id: string,
        outcome: IReminderDeliveryOutcome,
    ): Promise<boolean> {
        const rows = await this.databaseService.client
            .update(reminderDeliveriesTable)
            .set(
                outcome.status === 'sent'
                    ? { sentAt: outcome.sentAt, channel: outcome.channel }
                    : outcome.status === 'scheduled'
                      ? {
                            status: 'scheduled',
                            sentAt: null,
                            dueAt: outcome.dueAt,
                        }
                      : {
                            status: outcome.status,
                            sentAt: null,
                            error: outcome.reason,
                        },
            )
            .where(
                and(
                    eq(reminderDeliveriesTable.id, id),
                    eq(reminderDeliveriesTable.status, 'sent'),
                    isNull(reminderDeliveriesTable.channel),
                ),
            )
            .returning({ id: reminderDeliveriesTable.id });

        return rows.length > 0;
    }

    async deleteScheduledOutside(
        userId: string,
        from: string,
        to: string,
    ): Promise<number> {
        const rows = await this.databaseService.client
            .delete(reminderDeliveriesTable)
            .where(
                and(
                    eq(reminderDeliveriesTable.userId, userId),
                    eq(reminderDeliveriesTable.status, 'scheduled'),
                    or(
                        lt(reminderDeliveriesTable.localDate, from),
                        gt(reminderDeliveriesTable.localDate, to),
                    ),
                ),
            )
            .returning({ id: reminderDeliveriesTable.id });

        return rows.length;
    }

    async findDueRowsBetween(
        userId: string,
        from: Date,
        to: Date,
    ): Promise<IReminderDelivery[]> {
        return this.databaseService.client
            .select()
            .from(reminderDeliveriesTable)
            .where(
                and(
                    eq(reminderDeliveriesTable.userId, userId),
                    ne(reminderDeliveriesTable.status, 'skipped'),
                    gte(reminderDeliveriesTable.dueAt, from),
                    lte(reminderDeliveriesTable.dueAt, to),
                ),
            )
            .orderBy(asc(reminderDeliveriesTable.dueAt));
    }

    async findAllForExport(userId: string): Promise<IDatabaseTableRows> {
        const db = this.databaseService.client;

        return {
            reminder_settings: await db
                .select()
                .from(reminderSettingsTable)
                .where(eq(reminderSettingsTable.userId, userId)),
        };
    }
}
