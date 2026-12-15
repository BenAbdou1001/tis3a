import { Module } from '@nestjs/common';
import { RemindersDomain } from '@modules/reminders/domains/reminders.domain';
import { RemindersRepositoryModule } from '@modules/reminders/reminders.repository.module';
import { RemindersUtil } from '@modules/reminders/utils/reminders.util';

@Module({
    controllers: [],
    providers: [RemindersDomain, RemindersUtil],
    exports: [RemindersDomain, RemindersUtil],
    imports: [RemindersRepositoryModule],
})
export class RemindersDomainModule {}
