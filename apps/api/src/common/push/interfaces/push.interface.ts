/** Where one notification goes: a browser subscription or an Expo device token. */
export type IPushTarget =
    | {
          kind: 'webpush';
          endpoint: string;
          keys: { p256dh: string; auth: string };
      }
    | { kind: 'expo'; token: string };

export interface IPushPayload {
    title: string;
    body: string;
    /** Opened when the user taps the notification. */
    url?: string;
}

/** `gone`: the device will never receive again (delete it). `failed`: try again later. */
export type IPushResult = 'ok' | 'gone' | 'failed';
