import { Module } from '@nestjs/common';
import { AreasDomainModule } from '@modules/areas/areas.domain.module';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { PlansDomain } from '@modules/plans/domains/plans.domain';
import { PlansRepositoryModule } from '@modules/plans/plans.repository.module';
import { PlansUtil } from '@modules/plans/utils/plans.util';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [PlansDomain, PlansUtil],
    exports: [PlansDomain, PlansUtil],
    imports: [
        PlansRepositoryModule,
        AreasDomainModule,
        DaysDomainModule,
        TasksDomainModule,
        UsersDomainModule,
    ],
})
export class PlansDomainModule {}
