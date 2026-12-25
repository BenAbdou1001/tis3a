import { Controller, Get, HttpCode, Post } from '@nestjs/common';
import type { ShareDto, WeekDto, WeekRecapDto } from '@tis3a/contracts';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body, Param } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { ClosesShareRequestSchema } from '@modules/closes/dtos/request/closes.share.request.dto';
import type { ClosesShareRequestDto } from '@modules/closes/dtos/request/closes.share.request.dto';
import { ClosesShareResponseSchema } from '@modules/closes/dtos/response/closes.share.response.dto';
import { WeeksGetRequestSchema } from '@modules/weeks/dtos/request/weeks.get.request.dto';
import type { WeeksGetRequestDto } from '@modules/weeks/dtos/request/weeks.get.request.dto';
import { WeeksRecapSchema } from '@modules/weeks/dtos/weeks.recap.dto';
import { WeeksSchema } from '@modules/weeks/dtos/weeks.dto';
import { WeeksHttpService } from '@modules/weeks/services/weeks.http.service';

@Controller({ version: '1', path: '/weeks' })
export class WeeksUserController {
    constructor(private readonly weeksHttpService: WeeksHttpService) {}

    @Get('/get/:weekStart')
    @ApiSuccessResponse(
        'Everything the Week page renders for a past, the current or the next week; reading never creates data',
        WeeksSchema,
        200,
    )
    async get(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: WeeksGetRequestSchema }) params: WeeksGetRequestDto,
    ): Promise<IResponseReturn<WeekDto>> {
        return this.weeksHttpService.get(user.id, params.weekStart);
    }

    @Get('/recap/:weekStart')
    @ApiSuccessResponse(
        "The wrap-up recap of a week: each area's planned and logged time, its days, best time and most kept habit, goal progress and the tasks to carry over",
        WeeksRecapSchema,
        200,
    )
    async recap(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: WeeksGetRequestSchema }) params: WeeksGetRequestDto,
    ): Promise<IResponseReturn<WeekRecapDto>> {
        return this.weeksHttpService.getRecap(user.id, params.weekStart);
    }

    @Post('/share/:weekStart')
    @HttpCode(200)
    @ApiSuccessResponse(
        "Render the week's card (story or post) and sign a 15-minute link; pending after 2 s, poll by sending it again",
        ClosesShareResponseSchema,
        200,
    )
    async share(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: WeeksGetRequestSchema }) params: WeeksGetRequestDto,
        @Body({ schema: ClosesShareRequestSchema })
        body: ClosesShareRequestDto,
    ): Promise<IResponseReturn<ShareDto>> {
        return this.weeksHttpService.share(user.id, params.weekStart, body);
    }
}
