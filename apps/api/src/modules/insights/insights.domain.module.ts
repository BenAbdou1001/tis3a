import { Module } from '@nestjs/common';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { HabitsDomainModule } from '@modules/habits/habits.domain.module';
import { InsightsDomain } from '@modules/insights/domains/insights.domain';
import { InsightsUtil } from '@modules/insights/utils/insights.util';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [InsightsDomain, InsightsUtil],
    exports: [InsightsDomain, InsightsUtil],
    imports: [
        UsersDomainModule,
        DaysDomainModule,
        PlansDomainModule,
        SessionsDomainModule,
        HabitsDomainModule,
    ],
})
export class InsightsDomainModule {}
