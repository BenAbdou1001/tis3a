import { Controller, Get } from '@nestjs/common';
import type { InsightsDto } from '@tis3a/contracts';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Query } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { InsightsSchema } from '@modules/insights/dtos/insights.dto';
import { InsightsGetRequestSchema } from '@modules/insights/dtos/request/insights.get.request.dto';
import type { InsightsGetRequestDto } from '@modules/insights/dtos/request/insights.get.request.dto';
import { InsightsHttpService } from '@modules/insights/services/insights.http.service';

@Controller({ version: '1', path: '/insights' })
export class InsightsUserController {
    constructor(private readonly insightsHttpService: InsightsHttpService) {}

    @Get('/get')
    @ApiSuccessResponse(
        "A period's focus figures, planned vs logged per area, prayer periods, bars, habit rates, the previous period when comparable, each area's time, the longest days, the reviewed goals, and up to four observations",
        InsightsSchema,
        200,
    )
    async get(
        @AppUser() user: IAppRequestUser,
        @Query({ schema: InsightsGetRequestSchema })
        query: InsightsGetRequestDto,
    ): Promise<IResponseReturn<InsightsDto>> {
        return this.insightsHttpService.get(user.id, query);
    }
}
