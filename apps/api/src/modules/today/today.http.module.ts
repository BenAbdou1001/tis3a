import { Module } from '@nestjs/common';
import { DaypartsDomainModule } from '@modules/dayparts/dayparts.domain.module';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { HabitsDomainModule } from '@modules/habits/habits.domain.module';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { TodayDomainModule } from '@modules/today/today.domain.module';
import { TodayHttpService } from '@modules/today/services/today.http.service';

@Module({
    controllers: [],
    providers: [TodayHttpService],
    exports: [TodayHttpService],
    imports: [
        TodayDomainModule,
        DaysDomainModule,
        DaypartsDomainModule,
        SessionsDomainModule,
        TasksDomainModule,
        HabitsDomainModule,
    ],
})
export class TodayHttpModule {}
