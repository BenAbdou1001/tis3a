import { Module } from '@nestjs/common';
import { AreasDomainModule } from '@modules/areas/areas.domain.module';
import { ClosesRepositoryModule } from '@modules/closes/closes.repository.module';
import { ClosesDomain } from '@modules/closes/domains/closes.domain';
import { ClosesShareDomain } from '@modules/closes/domains/closes.share.domain';
import { ClosesUtil } from '@modules/closes/utils/closes.util';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { HabitsDomainModule } from '@modules/habits/habits.domain.module';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [ClosesDomain, ClosesShareDomain, ClosesUtil],
    exports: [ClosesDomain, ClosesShareDomain, ClosesUtil],
    imports: [
        ClosesRepositoryModule,
        UsersDomainModule,
        AreasDomainModule,
        DaysDomainModule,
        SessionsDomainModule,
        TasksDomainModule,
        HabitsDomainModule,
        PlansDomainModule,
    ],
})
export class ClosesDomainModule {}
