import { Module } from '@nestjs/common';
import { NotesRepository } from '@modules/notes/repositories/notes.repository';

@Module({
    controllers: [],
    providers: [NotesRepository],
    exports: [NotesRepository],
    imports: [],
})
export class NotesRepositoryModule {}
