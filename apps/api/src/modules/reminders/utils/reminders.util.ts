import { Injectable } from '@nestjs/common';
import { PRAYERS, TIMER_ACTIONS } from '@tis3a/contracts';
import type {
    Prayer,
    ReminderDueDto,
    PushSubscribeRequest,
    ReminderLeadMinutes,
    ReminderSettingsDto,
    TimerAction,
} from '@tis3a/contracts';
import type { IPrayerTimes } from '@common/prayer/interfaces/prayer.interface';
import type { IPushPayload } from '@common/push/interfaces/push.interface';
import {
    RemindersNotificationUrl,
    RemindersPrayerNames,
    RemindersSendIntervalSeconds,
    RemindersUserAgentMaxLength,
} from '@modules/reminders/constants/reminders.constant';
import type {
    IPushSubscriptionInput,
    IReminderDeliveryPlan,
    IReminderDue,
    IReminderSettings,
    IReminderSettingsChange,
} from '@modules/reminders/interfaces/reminders.interface';

@Injectable()
export class RemindersUtil {
    mapSettings(row: IReminderSettings): ReminderSettingsDto {
        return {
            enabled: row.enabled,
            prayers: {
                fajr: row.fajr,
                dhuhr: row.dhuhr,
                asr: row.asr,
                maghrib: row.maghrib,
                isha: row.isha,
            },
            // the column is a smallint limited to these values by a check constraint
            leadMinutes: row.leadMinutes as ReminderLeadMinutes,
            mutedUntil: row.mutedUntil?.toISOString() ?? null,
        };
    }

    /** Flattens the request into columns; a missing key stays untouched. */
    toSettingsChange({
        enabled,
        prayers,
        leadMinutes,
    }: {
        enabled?: boolean;
        prayers?: Partial<Record<Prayer, boolean>>;
        leadMinutes?: number;
    }): IReminderSettingsChange {
        return Object.fromEntries(
            Object.entries({ enabled, ...prayers, leadMinutes }).filter(
                ([, value]) => value !== undefined,
            ),
        );
    }

    toSubscriptionInput(
        body: PushSubscribeRequest,
        userAgent: string | undefined,
    ): IPushSubscriptionInput {
        const agent = userAgent?.slice(0, RemindersUserAgentMaxLength) ?? null;
        return body.kind === 'webpush'
            ? {
                  kind: 'webpush',
                  endpoint: body.endpoint,
                  p256dh: body.keys.p256dh,
                  auth: body.keys.auth,
                  userAgent: agent,
              }
            : {
                  kind: 'expo',
                  endpoint: body.token,
                  p256dh: null,
                  auth: null,
                  userAgent: agent,
              };
    }

    /** The date after a `YYYY-MM-DD`, counted in UTC so daylight saving never skips or repeats a day. */
    nextDate(date: string): string {
        const [year, month, day] = date.split('-').map(Number);

        return new Date(Date.UTC(year, month - 1, day + 1))
            .toISOString()
            .slice(0, 10);
    }

    /**
     * When a reminder is due: `leadMinutes` before the prayer, and at least one send interval before it, so a
     * 0-minute reminder still leaves before the prayer time.
     */
    dueAt(prayerAt: Date, leadMinutes: number): Date {
        return new Date(
            prayerAt.getTime() -
                Math.max(leadMinutes * 60, RemindersSendIntervalSeconds) * 1000,
        );
    }

    /** One reminder per enabled prayer whose time is still ahead. */
    planDeliveries(
        settings: IReminderSettings,
        days: { date: string; times: IPrayerTimes }[],
        now: Date,
    ): IReminderDeliveryPlan[] {
        return days.flatMap(({ date, times }) =>
            PRAYERS.filter(
                prayer =>
                    settings[prayer] &&
                    times.instants[prayer].getTime() > now.getTime(),
            ).map(prayer => ({
                localDate: date,
                prayer,
                dueAt: this.dueAt(times.instants[prayer], settings.leadMinutes),
            })),
        );
    }

    /** Muted when the prayer falls before `mutedUntil`: a mute until Fajr still lets that Fajr's reminder go out. */
    isMuted(settings: IReminderSettings, prayerAt: Date): boolean {
        return settings.mutedUntil !== null && settings.mutedUntil > prayerAt;
    }

    /**
     * Title: the prayer's name; body: the name and its local `HH:MM`. With a running timer's tokens it offers pause
     * and stop (A2.9); without, no actions.
     */
    payload(
        prayer: Prayer,
        minuteOfDay: number,
        actionTokens: Record<TimerAction, string> | null = null,
    ): IPushPayload {
        const pad = (value: number): string => String(value).padStart(2, '0');
        const name = RemindersPrayerNames[prayer];

        return {
            title: name,
            body: `${name} ${pad(Math.floor(minuteOfDay / 60))}:${pad(minuteOfDay % 60)}`,
            url: RemindersNotificationUrl,
            ...(actionTokens && { actions: [...TIMER_ACTIONS], actionTokens }),
        };
    }

    mapDue(due: IReminderDue | null): ReminderDueDto | null {
        return due
            ? {
                  prayer: due.prayer,
                  at: due.at.toISOString(),
                  minutesTo: due.minutesTo,
              }
            : null;
    }
}
