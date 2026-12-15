import { Injectable } from '@nestjs/common';
import type {
    Prayer,
    PushSubscribeRequest,
    ReminderLeadMinutes,
    ReminderSettingsDto,
} from '@tis3a/contracts';
import { RemindersUserAgentMaxLength } from '@modules/reminders/constants/reminders.constant';
import type {
    IPushSubscriptionInput,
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
}
