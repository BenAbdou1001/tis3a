import { Module } from '@nestjs/common';
import { AccountDomain } from '@modules/account/domains/account.domain';
import { AccountUtil } from '@modules/account/utils/account.util';
import { AreasDomainModule } from '@modules/areas/areas.domain.module';
import { BlocksDomainModule } from '@modules/blocks/blocks.domain.module';
import { ClosesDomainModule } from '@modules/closes/closes.domain.module';
import { DaypartsDomainModule } from '@modules/dayparts/dayparts.domain.module';
import { HabitsDomainModule } from '@modules/habits/habits.domain.module';
import { NotesDomainModule } from '@modules/notes/notes.domain.module';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { RemindersDomainModule } from '@modules/reminders/reminders.domain.module';
import { ReviewsDomainModule } from '@modules/reviews/reviews.domain.module';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [AccountDomain, AccountUtil],
    exports: [AccountDomain, AccountUtil],
    imports: [
        UsersDomainModule,
        BlocksDomainModule,
        RemindersDomainModule,
        AreasDomainModule,
        TasksDomainModule,
        NotesDomainModule,
        PlansDomainModule,
        DaypartsDomainModule,
        SessionsDomainModule,
        ReviewsDomainModule,
        HabitsDomainModule,
        ClosesDomainModule,
    ],
})
export class AccountDomainModule {}
