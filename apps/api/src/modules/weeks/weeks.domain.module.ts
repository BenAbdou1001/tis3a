import { Module } from '@nestjs/common';
import { DaypartsDomainModule } from '@modules/dayparts/dayparts.domain.module';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';
import { WeeksDomain } from '@modules/weeks/domains/weeks.domain';
import { WeeksUtil } from '@modules/weeks/utils/weeks.util';

@Module({
    controllers: [],
    providers: [WeeksDomain, WeeksUtil],
    exports: [WeeksDomain, WeeksUtil],
    imports: [
        UsersDomainModule,
        DaysDomainModule,
        PlansDomainModule,
        DaypartsDomainModule,
        SessionsDomainModule,
        TasksDomainModule,
    ],
})
export class WeeksDomainModule {}
