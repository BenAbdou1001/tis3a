import { Injectable } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';
import type {
    IDatabaseTableRows,
    IDatabaseTransactionClient,
} from '@common/database/interfaces/database.interface';
import { DatabaseService } from '@common/database/services/database.service';
import { AreasDomain } from '@modules/areas/domains/areas.domain';
import { NotesListMax } from '@modules/notes/constants/notes.constant';
import type { NotesCreateRequestDto } from '@modules/notes/dtos/request/notes.create.request.dto';
import type { NotesToTaskRequestDto } from '@modules/notes/dtos/request/notes.to-task.request.dto';
import type { NotesUpdateRequestDto } from '@modules/notes/dtos/request/notes.update.request.dto';
import { NotesAreaRequiredException } from '@modules/notes/exceptions/notes.area-required.exception';
import { NotesNotFoundException } from '@modules/notes/exceptions/notes.not-found.exception';
import type { INotes } from '@modules/notes/interfaces/notes.interface';
import { NotesRepository } from '@modules/notes/repositories/notes.repository';
import { TasksDomain } from '@modules/tasks/domains/tasks.domain';
import type { ITasksWithState } from '@modules/tasks/interfaces/tasks.interface';

/** A note is one line not to forget, kept on an area (or none) until it is ticked off: no date, no plan, no timer. */
@Injectable()
export class NotesDomain {
    constructor(
        private readonly notesRepository: NotesRepository,
        private readonly areasDomain: AreasDomain,
        private readonly tasksDomain: TasksDomain,
        private readonly databaseService: DatabaseService,
        private readonly clockService: ClockService,
    ) {}

    /** The area must be an active one of the user; it stays active until `tx` ends. */
    private async checkArea(
        userId: string,
        areaId: string,
        tx: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.areasDomain.holdActive(userId, areaId, tx);
        const areas = await this.areasDomain.getList(userId, tx);
        if (!areas.some(area => area.id === areaId)) {
            throw new NotesNotFoundException();
        }
    }

    /** The user's open notes of every area, newest first. */
    async getList(userId: string): Promise<INotes[]> {
        return this.notesRepository.findOpen(userId, NotesListMax);
    }

    async create(
        userId: string,
        { text, areaId }: NotesCreateRequestDto,
    ): Promise<INotes> {
        return this.databaseService.withTransaction(async tx => {
            if (areaId) {
                await this.checkArea(userId, areaId, tx);
            }

            return this.notesRepository.create(
                userId,
                { text, areaId: areaId ?? null },
                tx,
            );
        });
    }

    /** Changes only what is given; `done` sets or clears `doneAt`, a repeated tick keeps the first instant. */
    async update(
        userId: string,
        id: string,
        { done, ...changes }: NotesUpdateRequestDto,
    ): Promise<INotes> {
        return this.databaseService.withTransaction(async tx => {
            const current = await this.notesRepository.findOneById(
                userId,
                id,
                tx,
            );
            if (!current) {
                throw new NotesNotFoundException();
            }
            if (changes.areaId) {
                await this.checkArea(userId, changes.areaId, tx);
            }

            return (await this.notesRepository.update(
                userId,
                id,
                {
                    ...changes,
                    ...(done !== undefined && {
                        doneAt: done
                            ? (current.doneAt ?? this.clockService.now())
                            : null,
                    }),
                },
                tx,
            )) as INotes;
        });
    }

    async delete(userId: string, id: string): Promise<void> {
        if (!(await this.notesRepository.delete(userId, id))) {
            throw new NotesNotFoundException();
        }
    }

    /** An open note becomes a task of this week in its area (`areaId` for a general note) and is ticked off, or neither. */
    async toTask(
        userId: string,
        id: string,
        { areaId }: NotesToTaskRequestDto,
    ): Promise<ITasksWithState> {
        return this.databaseService.withTransaction(async tx => {
            // The lock lets a repeated request see the tick: one note never gives two tasks.
            const note = await this.notesRepository.findOneById(userId, id, tx);
            if (!note || note.doneAt) {
                throw new NotesNotFoundException();
            }
            const target = areaId ?? note.areaId;
            if (!target) {
                throw new NotesAreaRequiredException();
            }
            const task = await this.tasksDomain.create(
                userId,
                { title: note.text, areaId: target, thisWeek: true },
                tx,
            );
            await this.notesRepository.update(
                userId,
                id,
                { doneAt: this.clockService.now() },
                tx,
            );

            return task;
        });
    }

    /** Starting fresh: all of the user's notes. */
    async deleteAll(
        userId: string,
        tx?: IDatabaseTransactionClient,
    ): Promise<void> {
        await this.notesRepository.deleteAll(userId, tx);
    }

    /** Every row this module stores for the user, keyed by table name, for the account export. */
    async exportOf(userId: string): Promise<IDatabaseTableRows> {
        return this.notesRepository.findAllForExport(userId);
    }
}
