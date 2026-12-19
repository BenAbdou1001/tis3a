import { Module } from '@nestjs/common';
import { PlansDomainModule } from '@modules/plans/plans.domain.module';
import { ReviewsDomain } from '@modules/reviews/domains/reviews.domain';
import { ReviewsRepositoryModule } from '@modules/reviews/reviews.repository.module';
import { ReviewsUtil } from '@modules/reviews/utils/reviews.util';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';

@Module({
    controllers: [],
    providers: [ReviewsDomain, ReviewsUtil],
    exports: [ReviewsDomain, ReviewsUtil],
    imports: [ReviewsRepositoryModule, PlansDomainModule, TasksDomainModule],
})
export class ReviewsDomainModule {}
