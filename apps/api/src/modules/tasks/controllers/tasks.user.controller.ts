import { Controller, Delete, Get, HttpCode, Post, Put } from '@nestjs/common';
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
import { TasksCreateRequestSchema } from '@modules/tasks/dtos/request/tasks.create.request.dto';
import type { TasksCreateRequestDto } from '@modules/tasks/dtos/request/tasks.create.request.dto';
import { TasksIdRequestSchema } from '@modules/tasks/dtos/request/tasks.id.request.dto';
import type { TasksIdRequestDto } from '@modules/tasks/dtos/request/tasks.id.request.dto';
import { TasksListRequestSchema } from '@modules/tasks/dtos/request/tasks.list.request.dto';
import type { TasksListRequestDto } from '@modules/tasks/dtos/request/tasks.list.request.dto';
import { TasksUpdateRequestSchema } from '@modules/tasks/dtos/request/tasks.update.request.dto';
import type { TasksUpdateRequestDto } from '@modules/tasks/dtos/request/tasks.update.request.dto';
import { TasksListResponseSchema } from '@modules/tasks/dtos/response/tasks.list.response.dto';
import { TasksSchema } from '@modules/tasks/dtos/tasks.dto';
import type { TasksDto } from '@modules/tasks/dtos/tasks.dto';
import { TasksHttpService } from '@modules/tasks/services/tasks.http.service';

@Controller({ version: '1', path: '/tasks' })
export class TasksUserController {
    constructor(private readonly tasksHttpService: TasksHttpService) {}

    @Get('/list')
    @ApiSuccessResponse(
        'Tasks matching the filters, oldest first, with their derived state',
        TasksListResponseSchema,
        200,
    )
    async list(
        @AppUser() user: IAppRequestUser,
        @Query({ schema: TasksListRequestSchema }) query: TasksListRequestDto,
    ): Promise<IResponseReturn<TasksDto[]>> {
        return this.tasksHttpService.getList(user.id, query);
    }

    @Post('/create')
    @ApiSuccessResponse(
        'Create a task in an area, optionally in one of its sub-categories',
        TasksSchema,
        201,
    )
    async create(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: TasksCreateRequestSchema }) body: TasksCreateRequestDto,
    ): Promise<IResponseReturn<TasksDto>> {
        return this.tasksHttpService.create(user.id, body);
    }

    @Put('/update/:id')
    @ApiSuccessResponse(
        'Edit a task, its flags, or mark it done or open',
        TasksSchema,
        200,
    )
    async update(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: TasksIdRequestSchema }) params: TasksIdRequestDto,
        @Body({ schema: TasksUpdateRequestSchema }) body: TasksUpdateRequestDto,
    ): Promise<IResponseReturn<TasksDto>> {
        return this.tasksHttpService.update(user.id, params.id, body);
    }

    @Delete('/delete/:id')
    @HttpCode(204)
    @ApiNoContentResponse(
        'Delete a task; its sessions keep their time without it',
        204,
    )
    async delete(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: TasksIdRequestSchema }) params: TasksIdRequestDto,
    ): Promise<void> {
        return this.tasksHttpService.delete(user.id, params.id);
    }
}
