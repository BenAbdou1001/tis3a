import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body, Param } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { PlansSchema } from '@modules/plans/dtos/plans.dto';
import type { PlansDto } from '@modules/plans/dtos/plans.dto';
import { PlansScheduleSchema } from '@modules/plans/dtos/plans.schedule.dto';
import type { PlansScheduleDto } from '@modules/plans/dtos/plans.schedule.dto';
import { PlansCreateRequestSchema } from '@modules/plans/dtos/request/plans.create.request.dto';
import type { PlansCreateRequestDto } from '@modules/plans/dtos/request/plans.create.request.dto';
import { PlansRebalanceRequestSchema } from '@modules/plans/dtos/request/plans.rebalance.request.dto';
import type { PlansRebalanceRequestDto } from '@modules/plans/dtos/request/plans.rebalance.request.dto';
import { PlansWeekRequestSchema } from '@modules/plans/dtos/request/plans.week.request.dto';
import type { PlansWeekRequestDto } from '@modules/plans/dtos/request/plans.week.request.dto';
import { PlansGetResponseSchema } from '@modules/plans/dtos/response/plans.get.response.dto';
import { PlansHttpService } from '@modules/plans/services/plans.http.service';

@Controller({ version: '1', path: '/plans' })
export class PlansUserController {
    constructor(private readonly plansHttpService: PlansHttpService) {}

    @Get('/get/:weekStart')
    @ApiSuccessResponse(
        'The plan of a week, or null; reading never creates one',
        PlansGetResponseSchema,
        200,
    )
    async get(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: PlansWeekRequestSchema }) params: PlansWeekRequestDto,
    ): Promise<IResponseReturn<PlansDto | null>> {
        return this.plansHttpService.getOne(user.id, params.weekStart);
    }

    @Get('/schedule/:weekStart')
    @ApiSuccessResponse(
        "The week's seven days with each focus block's session (arrange) or each area's minutes left (own)",
        PlansScheduleSchema,
        200,
    )
    async schedule(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: PlansWeekRequestSchema }) params: PlansWeekRequestDto,
    ): Promise<IResponseReturn<PlansScheduleDto>> {
        return this.plansHttpService.getSchedule(user.id, params.weekStart);
    }

    @Post('/create')
    @ApiSuccessResponse(
        'Create the plan of this or next week, with its new areas and goal tasks, in one transaction',
        PlansSchema,
        201,
    )
    async create(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: PlansCreateRequestSchema }) body: PlansCreateRequestDto,
    ): Promise<IResponseReturn<PlansDto>> {
        return this.plansHttpService.create(user.id, body);
    }

    @Post('/rebalance/:weekStart')
    @HttpCode(200)
    @ApiSuccessResponse(
        "Rebalance the current week's points from today, keeping the earlier days and the history",
        PlansSchema,
        200,
    )
    async rebalance(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: PlansWeekRequestSchema }) params: PlansWeekRequestDto,
        @Body({ schema: PlansRebalanceRequestSchema })
        body: PlansRebalanceRequestDto,
    ): Promise<IResponseReturn<PlansDto>> {
        return this.plansHttpService.rebalance(user.id, params.weekStart, body);
    }
}
