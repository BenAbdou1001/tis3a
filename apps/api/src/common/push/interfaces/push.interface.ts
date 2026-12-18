import type { ReminderPushPayload } from '@tis3a/contracts';

/** Where one notification goes: a browser subscription or an Expo device token. */
export type IPushTarget =
    | {
          kind: 'webpush';
          endpoint: string;
          keys: { p256dh: string; auth: string };
      }
    | { kind: 'expo'; token: string };

/** The notification (contracts `ReminderPushPayload`): `url` is opened on tap; `actions` and their tokens are optional. */
export type IPushPayload = ReminderPushPayload;

/** `gone`: the device will never receive again (delete it). `failed`: try again later. */
export type IPushResult = 'ok' | 'gone' | 'failed';
