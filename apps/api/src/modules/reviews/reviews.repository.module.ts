import { Module } from '@nestjs/common';
import { ReviewsRepository } from '@modules/reviews/repositories/reviews.repository';

@Module({
    controllers: [],
    providers: [ReviewsRepository],
    exports: [ReviewsRepository],
    imports: [],
})
export class ReviewsRepositoryModule {}
