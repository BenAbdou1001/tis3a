import { Controller, Get } from '@nestjs/common';
import type { DayDto } from '@tis3a/contracts';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Param, Query } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { DaysGetRequestSchema } from '@modules/days/dtos/request/days.get.request.dto';
import type { DaysGetRequestDto } from '@modules/days/dtos/request/days.get.request.dto';
import { DaysRangeRequestSchema } from '@modules/days/dtos/request/days.range.request.dto';
import type { DaysRangeRequestDto } from '@modules/days/dtos/request/days.range.request.dto';
import { DaysResponseSchema } from '@modules/days/dtos/response/days.response.dto';
import { DaysHttpService } from '@modules/days/services/days.http.service';

@Controller({ version: '1', path: '/days' })
export class DaysUserController {
    constructor(private readonly daysHttpService: DaysHttpService) {}

    @Get('/get/:date')
    @ApiSuccessResponse(
        'The prayers and ten blocks of one date',
        DaysResponseSchema,
        200,
    )
    async get(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: DaysGetRequestSchema }) params: DaysGetRequestDto,
    ): Promise<IResponseReturn<DayDto>> {
        return this.daysHttpService.get(user.id, params);
    }

    @Get('/range')
    @ApiSuccessResponse(
        'The prayers and ten blocks of every date from `from` to `to` (at most 42 days)',
        DaysResponseSchema,
        200,
        'list',
    )
    async range(
        @AppUser() user: IAppRequestUser,
        @Query({ schema: DaysRangeRequestSchema }) query: DaysRangeRequestDto,
    ): Promise<IResponseReturn<DayDto[]>> {
        return this.daysHttpService.range(user.id, query);
    }
}
