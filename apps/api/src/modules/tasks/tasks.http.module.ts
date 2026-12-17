import { Module } from '@nestjs/common';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { TasksHttpService } from '@modules/tasks/services/tasks.http.service';

@Module({
    controllers: [],
    providers: [TasksHttpService],
    exports: [TasksHttpService],
    imports: [TasksDomainModule],
})
export class TasksHttpModule {}
