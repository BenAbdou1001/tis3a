import { Controller, Get } from '@nestjs/common';
import type { WeekDto } from '@tis3a/contracts';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Param } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { WeeksGetRequestSchema } from '@modules/weeks/dtos/request/weeks.get.request.dto';
import type { WeeksGetRequestDto } from '@modules/weeks/dtos/request/weeks.get.request.dto';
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
}
