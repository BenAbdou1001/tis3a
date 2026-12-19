import { Module } from '@nestjs/common';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { ReviewsDomainModule } from '@modules/reviews/reviews.domain.module';
import { ReviewsHttpService } from '@modules/reviews/services/reviews.http.service';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';

@Module({
    controllers: [],
    providers: [ReviewsHttpService],
    exports: [ReviewsHttpService],
    imports: [ReviewsDomainModule, PlansDomainModule, TasksDomainModule],
})
export class ReviewsHttpModule {}
