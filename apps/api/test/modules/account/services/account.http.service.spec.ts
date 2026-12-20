import type { ConfigService } from '@nestjs/config';
import type { AccountDomain } from '@modules/account/domains/account.domain';
import { AccountHttpService } from '@modules/account/services/account.http.service';
import { AccountUtil } from '@modules/account/utils/account.util';
import { AuthUtil } from '@modules/auth/utils/auth.util';

describe('AccountHttpService', () => {
    const accountDomain = { exportOf: vi.fn(), delete: vi.fn() };
    const configService = {
        getOrThrow: () => ({ apiOrigin: 'https://api.tis3a.app' }),
    };
    const service = new AccountHttpService(
        configService as unknown as ConfigService,
        accountDomain as unknown as AccountDomain,
        new AccountUtil(),
        new AuthUtil(),
    );
    const read = async (stream: NodeJS.ReadableStream): Promise<Buffer> => {
        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
            chunks.push(Buffer.from(chunk));
        }

        return Buffer.concat(chunks);
    };

    beforeEach(() => {
        accountDomain.exportOf.mockResolvedValue({
            date: '2026-12-19',
            tables: { tasks: [{ id: 't1' }] },
        });
    });

    it('streams the JSON export as a dated attachment', async () => {
        const file = await service.export('u1', { format: 'json' });

        expect(file.getHeaders()).toMatchObject({
            type: 'application/json; charset=utf-8',
            disposition: 'attachment; filename=tis3a-export-2026-12-19.json',
        });
        expect(JSON.parse((await read(file.getStream())).toString())).toEqual({
            tasks: [{ id: 't1' }],
        });
    });

    it('streams the CSV export as a dated zip', async () => {
        const file = await service.export('u1', { format: 'csv' });

        expect(file.getHeaders()).toMatchObject({
            type: 'application/zip',
            disposition: 'attachment; filename=tis3a-export-2026-12-19.zip',
        });
        expect((await read(file.getStream())).readUInt32LE(0)).toBe(0x04034b50);
    });

    it('deletes, then clears the three session cookies as secure', async () => {
        const response = { clearCookie: vi.fn() };

        await service.delete('u1', { confirmation: 'احذف' }, response);

        expect(accountDomain.delete).toHaveBeenCalledWith('u1', 'احذف');
        expect(response.clearCookie.mock.calls.map(([name]) => name)).toEqual([
            'tis3a_at',
            'tis3a_rt',
            'tis3a_csrf',
        ]);
        expect(response.clearCookie).toHaveBeenCalledWith(
            'tis3a_rt',
            expect.objectContaining({ secure: true, path: '/v1/auth' }),
        );
    });

    it('clears no cookie when the deletion is refused', async () => {
        const response = { clearCookie: vi.fn() };
        accountDomain.delete.mockRejectedValueOnce(new Error('mismatch'));

        await expect(
            service.delete('u1', { confirmation: 'x' }, response),
        ).rejects.toThrow('mismatch');
        expect(response.clearCookie).not.toHaveBeenCalled();
    });
});
