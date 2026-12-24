import { Controller, Delete, Get, HttpCode, Post, Put } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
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
import { SessionsTimerRestoreRequestSchema } from '@modules/sessions/dtos/request/sessions.timer-restore.request.dto';
import type { SessionsTimerRestoreRequestDto } from '@modules/sessions/dtos/request/sessions.timer-restore.request.dto';
import { SessionsTimerStartRequestSchema } from '@modules/sessions/dtos/request/sessions.timer-start.request.dto';
import type { SessionsTimerStartRequestDto } from '@modules/sessions/dtos/request/sessions.timer-start.request.dto';
import { SessionsTimerTaskRequestSchema } from '@modules/sessions/dtos/request/sessions.timer-task.request.dto';
import type { SessionsTimerTaskRequestDto } from '@modules/sessions/dtos/request/sessions.timer-task.request.dto';
import {
    SessionsSchema,
    SessionsTimerSchema,
    SessionsTimerStopSchema,
} from '@modules/sessions/dtos/sessions.dto';
import type {
    SessionsDto,
    SessionsTimerDto,
    SessionsTimerStopDto,
} from '@modules/sessions/dtos/sessions.dto';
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

    @Get('/timer')
    @ApiSuccessResponse(
        'The running timer with the server clock, or `null`',
        SessionsTimerSchema.nullable(),
        200,
    )
    async getTimer(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<SessionsTimerDto | null>> {
        return this.sessionsHttpService.getTimer(user.id);
    }

    @Post('/timer/start')
    @HttpCode(200)
    @Throttle({ default: { limit: 30, ttl: 60_000 } })
    @ApiSuccessResponse(
        'Start the timer now (30/min); refused while one runs',
        SessionsTimerSchema,
        200,
    )
    async startTimer(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: SessionsTimerStartRequestSchema })
        body: SessionsTimerStartRequestDto,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.sessionsHttpService.startTimer(user.id, body);
    }

    @Put('/timer/task')
    @ApiSuccessResponse(
        'Pick, change or clear the task of the timer; its time goes on',
        SessionsTimerSchema,
        200,
    )
    async setTimerTask(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: SessionsTimerTaskRequestSchema })
        body: SessionsTimerTaskRequestDto,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.sessionsHttpService.setTimerTask(user.id, body);
    }

    @Post('/timer/pause')
    @HttpCode(200)
    @ApiSuccessResponse(
        'Pause the timer (idempotent)',
        SessionsTimerSchema,
        200,
    )
    async pauseTimer(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.sessionsHttpService.pauseTimer(user.id);
    }

    @Post('/timer/resume')
    @HttpCode(200)
    @ApiSuccessResponse(
        'Resume the timer (idempotent)',
        SessionsTimerSchema,
        200,
    )
    async resumeTimer(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.sessionsHttpService.resumeTimer(user.id);
    }

    @Post('/timer/stop')
    @HttpCode(200)
    @ApiSuccessResponse(
        'Stop the timer: under 300 s it is discarded (restorable for 5 s), else it is saved as a session',
        SessionsTimerStopSchema,
        200,
    )
    async stopTimer(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<SessionsTimerStopDto>> {
        return this.sessionsHttpService.stopTimer(user.id);
    }

    @Post('/timer/restore')
    @HttpCode(200)
    @ApiSuccessResponse(
        'Bring back, with its original start, a timer discarded less than 5 s ago',
        SessionsTimerSchema,
        200,
    )
    async restoreTimer(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: SessionsTimerRestoreRequestSchema })
        body: SessionsTimerRestoreRequestDto,
    ): Promise<IResponseReturn<SessionsTimerDto>> {
        return this.sessionsHttpService.restoreTimer(
            user.id,
            body.restoreToken,
        );
    }
}
