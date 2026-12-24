import { Module } from '@nestjs/common';
import { NotesDomainModule } from '@modules/notes/notes.domain.module';
import { NotesHttpService } from '@modules/notes/services/notes.http.service';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';

@Module({
    controllers: [],
    providers: [NotesHttpService],
    exports: [NotesHttpService],
    imports: [NotesDomainModule, TasksDomainModule],
})
export class NotesHttpModule {}
