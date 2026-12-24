import { Module } from '@nestjs/common';
import { DaypartsDomainModule } from '@modules/dayparts/dayparts.domain.module';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { HabitsDomainModule } from '@modules/habits/habits.domain.module';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { TodayDomain } from '@modules/today/domains/today.domain';
import { TodayUtil } from '@modules/today/utils/today.util';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [TodayDomain, TodayUtil],
    exports: [TodayDomain, TodayUtil],
    imports: [
        UsersDomainModule,
        DaysDomainModule,
        PlansDomainModule,
        DaypartsDomainModule,
        SessionsDomainModule,
        TasksDomainModule,
        HabitsDomainModule,
    ],
})
export class TodayDomainModule {}
