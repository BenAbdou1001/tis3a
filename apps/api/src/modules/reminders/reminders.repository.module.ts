import { Module } from '@nestjs/common';
import { RemindersRepository } from '@modules/reminders/repositories/reminders.repository';

@Module({
    controllers: [],
    providers: [RemindersRepository],
    exports: [RemindersRepository],
    imports: [],
})
export class RemindersRepositoryModule {}
