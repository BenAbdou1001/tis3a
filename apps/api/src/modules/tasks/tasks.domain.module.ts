import { Module } from '@nestjs/common';
import { AreasDomainModule } from '@modules/areas/areas.domain.module';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import { TasksRepositoryModule } from '@modules/tasks/tasks.repository.module';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

@Module({
    controllers: [],
    providers: [TasksDomain, TasksUtil],
    exports: [TasksDomain, TasksUtil],
    imports: [TasksRepositoryModule, AreasDomainModule],
})
export class TasksDomainModule {}
