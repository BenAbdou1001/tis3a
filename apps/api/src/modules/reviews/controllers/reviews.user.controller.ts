import { Controller, Post } from '@nestjs/common';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body, Param } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { ReviewsCompleteRequestSchema } from '@modules/reviews/dtos/request/reviews.complete.request.dto';
import type { ReviewsCompleteRequestDto } from '@modules/reviews/dtos/request/reviews.complete.request.dto';
import { ReviewsWeekRequestSchema } from '@modules/reviews/dtos/request/reviews.week.request.dto';
import type { ReviewsWeekRequestDto } from '@modules/reviews/dtos/request/reviews.week.request.dto';
import { ReviewsSchema } from '@modules/reviews/dtos/reviews.dto';
import type { ReviewsDto } from '@modules/reviews/dtos/reviews.dto';
import { ReviewsHttpService } from '@modules/reviews/services/reviews.http.service';

@Controller({ version: '1', path: '/reviews' })
export class ReviewsUserController {
    constructor(private readonly reviewsHttpService: ReviewsHttpService) {}

    @Post('/complete/:weekStart')
    @ApiSuccessResponse(
        "Complete the week's wrap-up: verdict, carry-over and next week's plan, in one transaction, once per week",
        ReviewsSchema,
        201,
    )
    async complete(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: ReviewsWeekRequestSchema })
        params: ReviewsWeekRequestDto,
        @Body({ schema: ReviewsCompleteRequestSchema })
        body: ReviewsCompleteRequestDto,
    ): Promise<IResponseReturn<ReviewsDto>> {
        return this.reviewsHttpService.complete(
            user.id,
            params.weekStart,
            body,
        );
    }
}
