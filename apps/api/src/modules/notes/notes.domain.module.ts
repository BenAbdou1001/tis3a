import { Module } from '@nestjs/common';
import { AreasDomainModule } from '@modules/areas/areas.domain.module';
import { NotesDomain } from '@modules/notes/domains/notes.domain';
import { NotesRepositoryModule } from '@modules/notes/notes.repository.module';
import { NotesUtil } from '@modules/notes/utils/notes.util';
import { TasksDomainModule } from '@modules/tasks/tasks.domain.module';

@Module({
    controllers: [],
    providers: [NotesDomain, NotesUtil],
    exports: [NotesDomain, NotesUtil],
    imports: [NotesRepositoryModule, AreasDomainModule, TasksDomainModule],
})
export class NotesDomainModule {}
