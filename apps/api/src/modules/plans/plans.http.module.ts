import { Module } from '@nestjs/common';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { PlansHttpService } from '@modules/plans/services/plans.http.service';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';

@Module({
    controllers: [],
    providers: [PlansHttpService],
    exports: [PlansHttpService],
    imports: [PlansDomainModule, TasksDomainModule, DaysDomainModule],
})
export class PlansHttpModule {}
