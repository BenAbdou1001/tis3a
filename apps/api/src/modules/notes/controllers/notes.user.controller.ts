import { Controller, Delete, Get, HttpCode, Post, Put } from '@nestjs/common';
import { AppUser } from '@app/decorators/app.decorator';
import {
    ApiNoContentResponse,
    ApiSuccessResponse,
} from '@app/decorators/app.swagger.decorator';
import type { IAppRequestUser } from '@app/interfaces/app.interface';
import { Body, Param } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { NotesSchema } from '@modules/notes/dtos/notes.dto';
import type { NotesDto } from '@modules/notes/dtos/notes.dto';
import { NotesCreateRequestSchema } from '@modules/notes/dtos/request/notes.create.request.dto';
import type { NotesCreateRequestDto } from '@modules/notes/dtos/request/notes.create.request.dto';
import { NotesIdRequestSchema } from '@modules/notes/dtos/request/notes.id.request.dto';
import type { NotesIdRequestDto } from '@modules/notes/dtos/request/notes.id.request.dto';
import { NotesToTaskRequestSchema } from '@modules/notes/dtos/request/notes.to-task.request.dto';
import type { NotesToTaskRequestDto } from '@modules/notes/dtos/request/notes.to-task.request.dto';
import { NotesUpdateRequestSchema } from '@modules/notes/dtos/request/notes.update.request.dto';
import type { NotesUpdateRequestDto } from '@modules/notes/dtos/request/notes.update.request.dto';
import { NotesListResponseSchema } from '@modules/notes/dtos/response/notes.list.response.dto';
import { NotesHttpService } from '@modules/notes/services/notes.http.service';
import { TasksSchema } from '@modules/tasks/dtos/tasks.dto';
import type { TasksDto } from '@modules/tasks/dtos/tasks.dto';

@Controller({ version: '1', path: '/notes' })
export class NotesUserController {
    constructor(private readonly notesHttpService: NotesHttpService) {}

    @Get('/list')
    @ApiSuccessResponse(
        'Open notes of every area, newest first (at most 200)',
        NotesListResponseSchema,
        200,
    )
    async list(
        @AppUser() user: IAppRequestUser,
    ): Promise<IResponseReturn<NotesDto[]>> {
        return this.notesHttpService.getList(user.id);
    }

    @Post('/create')
    @ApiSuccessResponse(
        'Write a note on an area, or a general one without',
        NotesSchema,
        201,
    )
    async create(
        @AppUser() user: IAppRequestUser,
        @Body({ schema: NotesCreateRequestSchema }) body: NotesCreateRequestDto,
    ): Promise<IResponseReturn<NotesDto>> {
        return this.notesHttpService.create(user.id, body);
    }

    @Put('/update/:id')
    @ApiSuccessResponse(
        'Edit a note, move it to another area, tick it off or bring it back',
        NotesSchema,
        200,
    )
    async update(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: NotesIdRequestSchema }) params: NotesIdRequestDto,
        @Body({ schema: NotesUpdateRequestSchema }) body: NotesUpdateRequestDto,
    ): Promise<IResponseReturn<NotesDto>> {
        return this.notesHttpService.update(user.id, params.id, body);
    }

    @Delete('/delete/:id')
    @HttpCode(204)
    @ApiNoContentResponse('Delete a note', 204)
    async delete(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: NotesIdRequestSchema }) params: NotesIdRequestDto,
    ): Promise<void> {
        return this.notesHttpService.delete(user.id, params.id);
    }

    @Post('/to-task/:id')
    @ApiSuccessResponse(
        'Turn an open note into a task of this week; the note is ticked off',
        TasksSchema,
        201,
    )
    async toTask(
        @AppUser() user: IAppRequestUser,
        @Param({ schema: NotesIdRequestSchema }) params: NotesIdRequestDto,
        @Body({ schema: NotesToTaskRequestSchema }) body: NotesToTaskRequestDto,
    ): Promise<IResponseReturn<TasksDto>> {
        return this.notesHttpService.toTask(user.id, params.id, body);
    }
}
