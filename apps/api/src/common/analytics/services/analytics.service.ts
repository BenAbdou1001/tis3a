import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { IAnalyticsConfig } from '@configs/analytics.config';

/** EU data region, as the web and mobile clients. */
const PosthogHost = 'https://eu.posthog.com';

/** Asks product analytics to forget a user. */
@Injectable()
export class AnalyticsService {
    private readonly logger = new Logger(AnalyticsService.name);
    private readonly config: IAnalyticsConfig;

    constructor(configService: ConfigService) {
        this.config = configService.getOrThrow<IAnalyticsConfig>('analytics');
    }

    /**
     * Queues the deletion of the PostHog person, events and recordings of `distinctId` (FR-05). Returns `false` when
     * PostHog is not configured or refused; never throws, since the account is already gone when this runs.
     * Sentry needs no request: the API and the clients never send a user to it (`scrubSentryEvent`).
     */
    async forget(distinctId: string): Promise<boolean> {
        const { posthogApiKey, posthogProjectId } = this.config;
        if (!posthogApiKey || !posthogProjectId) {
            return false;
        }
        try {
            const response = await fetch(
                `${PosthogHost}/api/projects/${encodeURIComponent(posthogProjectId)}/persons/bulk_delete/`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${posthogApiKey}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        distinct_ids: [distinctId],
                        delete_events: true,
                        delete_recordings: true,
                    }),
                    signal: AbortSignal.timeout(5000),
                },
            );
            if (!response.ok) {
                this.logger.warn(
                    `PostHog person delete refused: HTTP ${response.status}`,
                );
            }

            return response.ok;
        } catch (error) {
            // shortcut: no retry; a failed request is logged only. Move to the worker kit if failures show up.
            this.logger.warn(
                `PostHog person delete failed: ${(error as Error).name}`,
            );

            return false;
        }
    }
}
