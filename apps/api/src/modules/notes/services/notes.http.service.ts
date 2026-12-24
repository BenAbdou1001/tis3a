import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { NotesDomain } from '@modules/notes/domains/notes.domain';
import type { NotesDto } from '@modules/notes/dtos/notes.dto';
import type { NotesCreateRequestDto } from '@modules/notes/dtos/request/notes.create.request.dto';
import type { NotesToTaskRequestDto } from '@modules/notes/dtos/request/notes.to-task.request.dto';
import type { NotesUpdateRequestDto } from '@modules/notes/dtos/request/notes.update.request.dto';
import { NotesUtil } from '@modules/notes/utils/notes.util';
import type { TasksDto } from '@modules/tasks/dtos/tasks.dto';
import { TasksUtil } from '@modules/tasks/utils/tasks.util';

@Injectable()
export class NotesHttpService {
    constructor(
        private readonly notesDomain: NotesDomain,
        private readonly notesUtil: NotesUtil,
        private readonly tasksUtil: TasksUtil,
    ) {}

    async getList(userId: string): Promise<IResponseReturn<NotesDto[]>> {
        const notes = await this.notesDomain.getList(userId);

        return { data: notes.map(note => this.notesUtil.mapDto(note)) };
    }

    async create(
        userId: string,
        body: NotesCreateRequestDto,
    ): Promise<IResponseReturn<NotesDto>> {
        const note = await this.notesDomain.create(userId, body);

        return { data: this.notesUtil.mapDto(note) };
    }

    async update(
        userId: string,
        id: string,
        body: NotesUpdateRequestDto,
    ): Promise<IResponseReturn<NotesDto>> {
        const note = await this.notesDomain.update(userId, id, body);

        return { data: this.notesUtil.mapDto(note) };
    }

    async delete(userId: string, id: string): Promise<void> {
        await this.notesDomain.delete(userId, id);
    }

    async toTask(
        userId: string,
        id: string,
        body: NotesToTaskRequestDto,
    ): Promise<IResponseReturn<TasksDto>> {
        const task = await this.notesDomain.toTask(userId, id, body);

        return { data: this.tasksUtil.mapDto(task) };
    }
}
