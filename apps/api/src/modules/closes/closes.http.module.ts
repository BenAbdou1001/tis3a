import { Module } from '@nestjs/common';
import { ClosesDomainModule } from '@modules/closes/closes.domain.module';
import { ClosesHttpService } from '@modules/closes/services/closes.http.service';
import { HabitsDomainModule } from '@modules/habits/habits.domain.module';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';

@Module({
    controllers: [],
    providers: [ClosesHttpService],
    exports: [ClosesHttpService],
    imports: [ClosesDomainModule, HabitsDomainModule, TasksDomainModule],
})
export class ClosesHttpModule {}
