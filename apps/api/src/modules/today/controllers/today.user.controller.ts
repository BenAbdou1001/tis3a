import { Controller, Get } from '@nestjs/common';
import type { TodayDto } from '@tis3a/contracts';
import { AppUser } from '@app/decorators/app.decorator';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { TodaySchema } from '@modules/today/dtos/today.dto';
import { TodayHttpService } from '@modules/today/services/today.http.service';

@Controller({ version: '1', path: '/today' })
export class TodayUserController {
    constructor(private readonly todayHttpService: TodayHttpService) {}

    @Get()
    @ApiSuccessResponse(
        'Everything Today renders, with the focus recommendation (cached 30 s per user, cleared by any write)',
        TodaySchema,
        200,
    )
    async get(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<TodayDto>> {
        return this.todayHttpService.get(user.id);
    }
}
