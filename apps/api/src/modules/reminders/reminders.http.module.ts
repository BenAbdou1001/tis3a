import { Module } from '@nestjs/common';
import { RemindersDomainModule } from '@modules/reminders/reminders.domain.module';
import { RemindersHttpService } from '@modules/reminders/services/reminders.http.service';

@Module({
    controllers: [],
    providers: [RemindersHttpService],
    exports: [RemindersHttpService],
    imports: [RemindersDomainModule],
})
export class RemindersHttpModule {}
