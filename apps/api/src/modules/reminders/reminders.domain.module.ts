import { Module } from '@nestjs/common';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { RemindersDeliveryDomain } from '@modules/reminders/domains/reminders.delivery.domain';
import { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import { RemindersRepositoryModule } from '@modules/reminders/reminders.repository.module';
import { RemindersUtil } from '@modules/reminders/utils/reminders.util';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [RemindersDomain, RemindersDeliveryDomain, RemindersUtil],
    exports: [RemindersDomain, RemindersDeliveryDomain, RemindersUtil],
    imports: [
        RemindersRepositoryModule,
        UsersDomainModule,
        DaysDomainModule,
        SessionsDomainModule,
    ],
})
export class RemindersDomainModule {}
