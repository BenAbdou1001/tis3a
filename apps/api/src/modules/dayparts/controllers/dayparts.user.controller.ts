import { Controller, Delete, HttpCode, Put } from '@nestjs/common';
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
import { DaypartsSchema } from '@modules/dayparts/dtos/dayparts.dto';
import type { DaypartsDto } from '@modules/dayparts/dtos/dayparts.dto';
import { DaypartsBlockRequestSchema } from '@modules/dayparts/dtos/request/dayparts.block.request.dto';
import type { DaypartsBlockRequestDto } from '@modules/dayparts/dtos/request/dayparts.block.request.dto';
import { DaypartsDateRequestSchema } from '@modules/dayparts/dtos/request/dayparts.date.request.dto';
import type { DaypartsDateRequestDto } from '@modules/dayparts/dtos/request/dayparts.date.request.dto';
import { DaypartsUpdateRequestSchema } from '@modules/dayparts/dtos/request/dayparts.update.request.dto';
import type { DaypartsUpdateRequestDto } from '@modules/dayparts/dtos/request/dayparts.update.request.dto';
import { DaypartsHttpService } from '@modules/dayparts/services/dayparts.http.service';

@Controller({ version: '1', path: '/dayparts' })
export class DaypartsUserController {
    constructor(private readonly daypartsHttpService: DaypartsHttpService) {}

    @Put('/update/:block')
    @ApiSuccessResponse(
        'Divide a block of today, or of a later day of this week, for that day only',
        DaypartsSchema,
        200,
    )
    async update(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: DaypartsBlockRequestSchema })
        params: DaypartsBlockRequestDto,
        @Body({ schema: DaypartsUpdateRequestSchema })
        body: DaypartsUpdateRequestDto,
    ): Promise<IResponseReturn<DaypartsDto>> {
        return this.daypartsHttpService.update(user.id, params.block, body);
    }

    @Delete('/delete/:block')
    @HttpCode(204)
    @ApiNoContentResponse('Bring the suggestion of a block back', 204)
    async delete(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: DaypartsBlockRequestSchema })
        params: DaypartsBlockRequestDto,
        @Query({ schema: DaypartsDateRequestSchema })
        query: DaypartsDateRequestDto,
    ): Promise<void> {
        return this.daypartsHttpService.delete(
            user.id,
            params.block,
            query.date,
        );
    }
}
