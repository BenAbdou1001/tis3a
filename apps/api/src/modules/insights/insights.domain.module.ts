import { Module } from '@nestjs/common';
import { AreasDomainModule } from '@modules/areas/areas.domain.module';
import { ClosesDomainModule } from '@modules/closes/closes.domain.module';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { HabitsDomainModule } from '@modules/habits/habits.domain.module';
import { InsightsDomain } from '@modules/insights/domains/insights.domain';
import { InsightsUtil } from '@modules/insights/utils/insights.util';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { ReviewsDomainModule } from '@modules/reviews/reviews.domain.module';
import { SessionsDomainModule } from '@modules/sessions/sessions.domain.module';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [InsightsDomain, InsightsUtil],
    exports: [InsightsDomain, InsightsUtil],
    imports: [
        AreasDomainModule,
        UsersDomainModule,
        DaysDomainModule,
        PlansDomainModule,
        SessionsDomainModule,
        HabitsDomainModule,
        TasksDomainModule,
        ClosesDomainModule,
        ReviewsDomainModule,
    ],
})
export class InsightsDomainModule {}
