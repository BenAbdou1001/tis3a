import { Controller, Delete, Get, HttpCode, Post, Put } from '@nestjs/common';
import type { HabitHistoryDayDto } from '@tis3a/contracts';
import { AppUser } from '@app/decorators/app.decorator';
import {
    ApiNoContentResponse,
    ApiSuccessResponse,
} from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import {
    Body,
    Param,
    Query,
} from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { HabitsSchema } from '@modules/habits/dtos/habits.dto';
import type { HabitsDto } from '@modules/habits/dtos/habits.dto';
import { HabitsCheckRequestSchema } from '@modules/habits/dtos/request/habits.check.request.dto';
import type { HabitsCheckRequestDto } from '@modules/habits/dtos/request/habits.check.request.dto';
import { HabitsCreateRequestSchema } from '@modules/habits/dtos/request/habits.create.request.dto';
import type { HabitsCreateRequestDto } from '@modules/habits/dtos/request/habits.create.request.dto';
import { HabitsIdRequestSchema } from '@modules/habits/dtos/request/habits.id.request.dto';
import type { HabitsIdRequestDto } from '@modules/habits/dtos/request/habits.id.request.dto';
import { HabitsUpdateRequestSchema } from '@modules/habits/dtos/request/habits.update.request.dto';
import type { HabitsUpdateRequestDto } from '@modules/habits/dtos/request/habits.update.request.dto';
import { HabitsHistoryResponseSchema } from '@modules/habits/dtos/response/habits.history.response.dto';
import { HabitsListResponseSchema } from '@modules/habits/dtos/response/habits.list.response.dto';
import { HabitsHttpService } from '@modules/habits/services/habits.http.service';

@Controller({ version: '1', path: '/habits' })
export class HabitsUserController {
    constructor(private readonly habitsHttpService: HabitsHttpService) {}

    @Get('/list')
    @ApiSuccessResponse(
        "Active habits by position, with today's window, status, streak, week and slipping flag",
        HabitsListResponseSchema,
        200,
    )
    async list(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<HabitsDto[]>> {
        return this.habitsHttpService.getList(user.id);
    }

    @Get('/history/:id')
    @ApiSuccessResponse(
        'The last 365 days of a habit, ending today, with the streak at each date',
        HabitsHistoryResponseSchema,
        200,
    )
    async history(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: HabitsIdRequestSchema }) params: HabitsIdRequestDto,
    ): Promise<IResponseReturn<HabitHistoryDayDto[]>> {
        return this.habitsHttpService.getHistory(user.id, params.id);
    }

    @Post('/create')
    @ApiSuccessResponse(
        'Create a habit at a block with a 30, 60 or 90-minute length, last in the list',
        HabitsSchema,
        201,
    )
    async create(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: HabitsCreateRequestSchema })
        body: HabitsCreateRequestDto,
    ): Promise<IResponseReturn<HabitsDto>> {
        return this.habitsHttpService.create(user.id, body);
    }

    @Put('/update/:id')
    @ApiSuccessResponse(
        'Rename, recolor, move or resize a habit',
        HabitsSchema,
        200,
    )
    async update(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: HabitsIdRequestSchema }) params: HabitsIdRequestDto,
        @Body({ schema: HabitsUpdateRequestSchema })
        body: HabitsUpdateRequestDto,
    ): Promise<IResponseReturn<HabitsDto>> {
        return this.habitsHttpService.update(user.id, params.id, body);
    }

    @Delete('/delete/:id')
    @HttpCode(204)
    @ApiNoContentResponse('Archive a habit; its checks stay on record', 204)
    async delete(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: HabitsIdRequestSchema }) params: HabitsIdRequestDto,
    ): Promise<void> {
        return this.habitsHttpService.archive(user.id, params.id);
    }

    @Post('/check/:id')
    @ApiSuccessResponse(
        "Check the habit off for today (late after its window), or for yesterday until today's Isha",
        HabitsSchema,
        201,
    )
    async check(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: HabitsIdRequestSchema }) params: HabitsIdRequestDto,
        @Query({ schema: HabitsCheckRequestSchema })
        query: HabitsCheckRequestDto,
    ): Promise<IResponseReturn<HabitsDto>> {
        return this.habitsHttpService.check(user.id, params.id, query.date);
    }

    @Delete('/check/:id')
    @ApiSuccessResponse(
        "Undo a check of today, or of yesterday until today's Isha",
        HabitsSchema,
        200,
    )
    async uncheck(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: HabitsIdRequestSchema }) params: HabitsIdRequestDto,
        @Query({ schema: HabitsCheckRequestSchema })
        query: HabitsCheckRequestDto,
    ): Promise<IResponseReturn<HabitsDto>> {
        return this.habitsHttpService.uncheck(user.id, params.id, query.date);
    }
}
