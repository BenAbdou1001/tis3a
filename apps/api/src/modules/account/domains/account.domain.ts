import { Injectable } from '@nestjs/common';
import { ACCOUNT_DELETE_CONFIRMATION } from '@tis3a/contracts';
import { AnalyticsService } from '@common/analytics/services/analytics.service';
import { ClockService } from '@common/clock/services/clock.service';
import { AccountConfirmationMismatchException } from '@modules/account/exceptions/account.confirmation-mismatch.exception';
import type { IAccountExport } from '@modules/account/interfaces/account.interface';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { BlocksDomain } from '@modules/blocks/domains/blocks.domain';
import { ClosesDomain } from '@modules/closes/domains/closes.domain';
import { DaypartsDomain } from '@modules/dayparts/domains/dayparts.domain';
import { HabitsDomain } from '@modules/habits/domains/habits.domain';
import { NotesDomain } from '@modules/notes/domains/notes.domain';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import { ReviewsDomain } from '@modules/reviews/domains/reviews.domain';
import { SessionsDomain } from '@modules/sessions/domains/sessions.domain';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { UsersDomain } from '@modules/users/domains/users.domain';

/** Composes every owning module into the data export and the account deletion. No storage of its own. */
@Injectable()
export class AccountDomain {
    constructor(
        private readonly usersDomain: UsersDomain,
        private readonly blocksDomain: BlocksDomain,
        private readonly remindersDomain: RemindersDomain,
        private readonly areasDomain: AreasDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly notesDomain: NotesDomain,
        private readonly plansDomain: PlansDomain,
        private readonly daypartsDomain: DaypartsDomain,
        private readonly sessionsDomain: SessionsDomain,
        private readonly reviewsDomain: ReviewsDomain,
        private readonly habitsDomain: HabitsDomain,
        private readonly closesDomain: ClosesDomain,
        private readonly analyticsService: AnalyticsService,
        private readonly clockService: ClockService,
    ) {}

    /**
     * FR-02: every table the user owns. Tokens, push subscriptions, reminder deliveries, the running timer and
     * share images are left out: they are credentials or short-lived machinery, not the user's data.
     */
    async exportOf(userId: string): Promise<IAccountExport> {
        const parts = await Promise.all(
            [
                this.usersDomain,
                this.blocksDomain,
                this.remindersDomain,
                this.areasDomain,
                this.tasksDomain,
                this.notesDomain,
                this.plansDomain,
                this.daypartsDomain,
                this.sessionsDomain,
                this.reviewsDomain,
                this.habitsDomain,
                this.closesDomain,
            ].map(domain => domain.exportOf(userId)),
        );

        return {
            date: this.clockService.now().toISOString().slice(0, 10),
            tables: Object.assign({}, ...parts),
        };
    }

    /** FR-04, FR-05: the exact phrase, then the user and every owned row (cascade), then PostHog is asked to forget. */
    async delete(userId: string, confirmation: string): Promise<void> {
        if (confirmation !== ACCOUNT_DELETE_CONFIRMATION) {
            throw new AccountConfirmationMismatchException();
        }
        await this.usersDomain.deleteAccount(userId);
        await this.analyticsService.forget(userId);
    }
}
