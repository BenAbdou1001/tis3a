import { setTimeout as sleep } from 'node:timers/promises';
import type { OnApplicationBootstrap } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SHARE_LINK_MINUTES } from '@tis3a/contracts';
import type { ShareFormat } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import { RenderFailedException } from '@common/render/exceptions/render.failed.exception';
import type { IRenderCard } from '@common/render/interfaces/render.interface';
import { RenderService } from '@common/render/services/render.service';
import { WorkerService } from '@common/worker/services/worker.service';
import type { IShareConfig } from '@configs/share.config';
import {
    ClosesShareBackoffSeconds,
    ClosesShareBatch,
    ClosesShareKeepHours,
    ClosesSharePurgeIntervalSeconds,
    ClosesShareRenderIntervalSeconds,
    ClosesShareWaitMs,
    ClosesShareWeekReuseSeconds,
} from '@modules/closes/constants/closes.constant';
import { ClosesNotFoundException } from '@modules/closes/exceptions/closes.not-found.exception';
import type {
    IClosesShare,
    IClosesShareImageRow,
    IClosesShareSubject,
} from '@modules/closes/interfaces/closes.interface';
import { ClosesRepository } from '@modules/closes/repositories/closes.repository';
import { ClosesUtil } from '@modules/closes/utils/closes.util';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';

const HourMs = 3_600_000;
const MinuteMs = 60_000;

/** A5.2: the card of a closed day or of a week, rendered through the `share_images` queue and served by signed links. */
@Injectable()
export class ClosesShareDomain implements OnApplicationBootstrap {
    private readonly config: IShareConfig;

    constructor(
        private readonly closesRepository: ClosesRepository,
        private readonly closesUtil: ClosesUtil,
        private readonly daysDomain: DaysDomain,
        private readonly sessionsDomain: SessionsDomain,
        private readonly renderService: RenderService,
        private readonly workerService: WorkerService,
        private readonly clockService: ClockService,
        configService: ConfigService,
    ) {
        this.config = configService.getOrThrow<IShareConfig>('share');
    }

    /** FR-01: what the card of the user's close or week shows. */
    private async card({
        userId,
        closeId,
        weekStart,
        weekEnd,
        format,
    }: IClosesShareImageRow): Promise<IRenderCard> {
        const date =
            weekStart ??
            (closeId &&
                (await this.closesRepository.findOneById(userId, closeId))
                    ?.localDate);
        if (!date) {
            throw new ClosesNotFoundException();
        }
        const to = weekEnd ?? date;
        const [days, sessions] = await Promise.all([
            this.daysDomain.rangeFor(userId, date, to),
            this.sessionsDomain.getList(userId, date, to),
        ]);

        return {
            format,
            date,
            weekEnd,
            minutes: sessions.reduce(
                (sum, session) => sum + session.minutes,
                0,
            ),
            prayer: this.closesUtil.bestPrayer(sessions, days).prayer,
            address: this.config.address,
        };
    }

    /** FR-04: the render queue (retries included) and the 24-hour purge. */
    onApplicationBootstrap(): void {
        this.workerService.registerIntervalJob(
            'closes.render',
            ClosesShareRenderIntervalSeconds,
            async () => {
                await this.renderDue();
            },
        );
        this.workerService.registerIntervalJob(
            'closes.purge',
            ClosesSharePurgeIntervalSeconds,
            async () => {
                await this.purge();
            },
        );
    }

    /** Renders one queued image when its backoff has passed and no other run took it; never throws a render error. */
    async render(image: IClosesShareImageRow): Promise<void> {
        if (!this.closesUtil.shareDue(image, this.clockService.now())) {
            return;
        }
        const claimed = await this.closesRepository.claimImage(
            image.id,
            image.attempts,
        );
        if (!claimed) {
            return;
        }
        try {
            const png = this.renderService.card(await this.card(claimed));
            await this.closesRepository.completeImage(
                claimed.id,
                claimed.attempts,
                png,
            );
        } catch (error) {
            await this.closesRepository.failImage(
                claimed.id,
                claimed.attempts,
                error instanceof Error ? error.message : String(error),
                claimed.attempts >= ClosesShareBackoffSeconds.length,
            );
        }
    }

    /** One run of the queue: the oldest pending images that are due; one whose last run died is failed. */
    async renderDue(): Promise<void> {
        for (const image of await this.closesRepository.findDueImages(
            ClosesShareBatch,
        )) {
            if (this.closesUtil.shareStuck(image, this.clockService.now())) {
                await this.closesRepository.failImage(
                    image.id,
                    image.attempts,
                    'The render did not finish',
                    true,
                );
            } else {
                await this.render(image);
            }
        }
    }

    /** FR-04, D-09: deletes images older than 24 hours; returns how many. */
    async purge(): Promise<number> {
        return this.closesRepository.purgeExpiredImages(
            new Date(
                this.clockService.now().getTime() -
                    ClosesShareKeepHours * HourMs,
            ),
        );
    }

    /**
     * FR-02: queues the card (or reuses the one already queued or rendered), waits up to 2 s for it, then signs a
     * 15-minute link; still rendering → pending, out of retries → `render.failed`. The caller checks a week.
     */
    async share(
        userId: string,
        subject: IClosesShareSubject,
        format: ShareFormat,
    ): Promise<IClosesShare> {
        if (
            'closeId' in subject &&
            !(await this.closesRepository.findOneById(userId, subject.closeId))
        ) {
            throw new ClosesNotFoundException();
        }
        const now = this.clockService.now().getTime();
        const linkMs = SHARE_LINK_MINUTES * MinuteMs;
        // A reused image must outlive the link: the purge takes it 24 h after its creation.
        const reuseMs =
            'closeId' in subject
                ? ClosesShareKeepHours * HourMs - linkMs
                : ClosesShareWeekReuseSeconds * 1000;
        let image =
            (await this.closesRepository.findLatestImage(
                userId,
                subject,
                format,
                new Date(now - reuseMs),
            )) ??
            (await this.closesRepository.createImage(
                userId,
                subject,
                format,
                new Date(now),
            ));
        if (image.status === 'pending') {
            await Promise.race([
                this.render(image),
                sleep(ClosesShareWaitMs, undefined, { ref: false }),
            ]);
            image =
                (await this.closesRepository.findImage(userId, image.id)) ??
                image;
        }
        if (image.status === 'failed') {
            throw new RenderFailedException();
        }
        if (image.status === 'pending') {
            return { status: 'pending' };
        }
        const expiresAt = new Date(this.clockService.now().getTime() + linkMs);
        const token = this.closesUtil.signToken(
            image.id,
            expiresAt,
            this.config.secret,
        );

        return {
            status: 'ready',
            url: `${this.config.apiOrigin}/v1/share/${token}.png`,
            expiresAt,
        };
    }

    /** FR-03: the PNG behind a valid, unexpired link; anything else is not found. */
    async image(token: string): Promise<Buffer> {
        const id = this.closesUtil.verifyToken(
            token,
            this.clockService.now(),
            this.config.secret,
        );
        const png = id ? await this.closesRepository.findImagePng(id) : null;
        if (!png) {
            throw new ClosesNotFoundException();
        }

        return png;
    }
}
