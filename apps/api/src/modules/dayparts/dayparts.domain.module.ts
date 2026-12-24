import { Module } from '@nestjs/common';
import { AreasDomainModule } from '@modules/areas/areas.domain.module';
import { DaypartsRepositoryModule } from '@modules/dayparts/dayparts.repository.module';
import { DaypartsDomain } from '@modules/dayparts/domains/dayparts.domain';
import { DaypartsUtil } from '@modules/dayparts/utils/dayparts.util';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [DaypartsDomain, DaypartsUtil],
    exports: [DaypartsDomain, DaypartsUtil],
    imports: [
        DaypartsRepositoryModule,
        UsersDomainModule,
        AreasDomainModule,
        DaysDomainModule,
        PlansDomainModule,
    ],
})
export class DaypartsDomainModule {}
