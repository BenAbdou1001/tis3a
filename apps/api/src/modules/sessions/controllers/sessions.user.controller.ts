import { Controller, Delete, Get, HttpCode, Post } from '@nestjs/common';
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
import { SessionsCreateRequestSchema } from '@modules/sessions/dtos/request/sessions.create.request.dto';
import type { SessionsCreateRequestDto } from '@modules/sessions/dtos/request/sessions.create.request.dto';
import { SessionsIdRequestSchema } from '@modules/sessions/dtos/request/sessions.id.request.dto';
import type { SessionsIdRequestDto } from '@modules/sessions/dtos/request/sessions.id.request.dto';
import { SessionsListRequestSchema } from '@modules/sessions/dtos/request/sessions.list.request.dto';
import type { SessionsListRequestDto } from '@modules/sessions/dtos/request/sessions.list.request.dto';
import { SessionsSchema } from '@modules/sessions/dtos/sessions.dto';
import type { SessionsDto } from '@modules/sessions/dtos/sessions.dto';
import { SessionsHttpService } from '@modules/sessions/services/sessions.http.service';

@Controller({ version: '1', path: '/sessions' })
export class SessionsUserController {
    constructor(private readonly sessionsHttpService: SessionsHttpService) {}

    @Get('/list')
    @ApiSuccessResponse(
        'Non-deleted sessions from `from` to `to` (local dates, at most 42 days), oldest first, with their names',
        SessionsSchema.array(),
        200,
    )
    async list(
        @AppUser() user: IAppRequestUser,
        @Query({ schema: SessionsListRequestSchema })
        query: SessionsListRequestDto,
    ): Promise<IResponseReturn<SessionsDto[]>> {
        return this.sessionsHttpService.getList(user.id, query);
    }

    @Post('/create')
    @ApiSuccessResponse(
        'Log a session by hand: this week, at most 7 days back, ended by now, overlapping no other',
        SessionsSchema,
        201,
    )
    async create(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: SessionsCreateRequestSchema })
        body: SessionsCreateRequestDto,
    ): Promise<IResponseReturn<SessionsDto>> {
        return this.sessionsHttpService.create(user.id, body);
    }

    @Delete('/delete/:id')
    @HttpCode(204)
    @ApiNoContentResponse(
        'Delete a session; it can be restored for one day',
        204,
    )
    async delete(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: SessionsIdRequestSchema })
        params: SessionsIdRequestDto,
    ): Promise<void> {
        return this.sessionsHttpService.delete(user.id, params.id);
    }

    @Post('/restore/:id')
    @HttpCode(200)
    @ApiSuccessResponse(
        'Bring back, unchanged, a session deleted less than a day ago',
        SessionsSchema,
        200,
    )
    async restore(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: SessionsIdRequestSchema })
        params: SessionsIdRequestDto,
    ): Promise<IResponseReturn<SessionsDto>> {
        return this.sessionsHttpService.restore(user.id, params.id);
    }
}
