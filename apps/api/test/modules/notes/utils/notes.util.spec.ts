import { NotesUtil } from '@modules/notes/utils/notes.util';

describe('NotesUtil', () => {
    it('maps a note to its wire shape, without its owner', () => {
        const at = new Date('2026-12-14T08:00:00.000Z');

        expect(
            new NotesUtil().mapDto({
                id: 'n',
                userId: 'u',
                areaId: null,
                text: 'Call Sara',
                doneAt: null,
                createdAt: at,
                updatedAt: at,
            }),
        ).toEqual({
            id: 'n',
            text: 'Call Sara',
            areaId: null,
            createdAt: at.toISOString(),
            doneAt: null,
        });
    });
});
