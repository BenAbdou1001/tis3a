import { Module } from '@nestjs/common';
import { TasksRepository } from '@modules/tasks/repositories/tasks.repository';

@Module({
    controllers: [],
    providers: [TasksRepository],
    exports: [TasksRepository],
    imports: [],
})
export class TasksRepositoryModule {}
