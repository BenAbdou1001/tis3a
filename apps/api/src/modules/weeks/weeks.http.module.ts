import { Module } from '@nestjs/common';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { WeeksDomainModule } from '@modules/weeks/weeks.domain.module';
import { WeeksHttpService } from '@modules/weeks/services/weeks.http.service';

@Module({
    controllers: [],
    providers: [WeeksHttpService],
    exports: [WeeksHttpService],
    imports: [
        WeeksDomainModule,
        DaysDomainModule,
        PlansDomainModule,
        SessionsDomainModule,
        TasksDomainModule,
    ],
})
export class WeeksHttpModule {}
