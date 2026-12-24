import { Injectable } from '@nestjs/common';
import type { NotesDto } from '@modules/notes/dtos/notes.dto';
import type { INotes } from '@modules/notes/interfaces/notes.interface';

@Injectable()
export class NotesUtil {
    mapDto(note: INotes): NotesDto {
        return {
            id: note.id,
            text: note.text,
            areaId: note.areaId,
            createdAt: note.createdAt.toISOString(),
            doneAt: note.doneAt?.toISOString() ?? null,
        };
    }
}
