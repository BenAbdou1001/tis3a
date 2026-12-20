import { inflateRawSync } from 'node:zlib';
import { AccountUtil } from '@modules/account/utils/account.util';

describe('AccountUtil', () => {
    const util = new AccountUtil();

    describe('json', () => {
        it('yields one object keyed by table that parses back', () => {
            const tables = {
                areas: [{ id: 'a', name: 'عمل' }],
                tasks: [],
            };
            const text = [...util.json(tables)].join('');
            expect(JSON.parse(text)).toEqual(tables);
        });

        it('yields an empty object for no table', () => {
            expect([...util.json({})].join('')).toBe('{}');
        });
    });

    describe('csv', () => {
        it('writes a BOM, a header and quoted cells; dates as ISO and objects as JSON', () => {
            const csv = util.csv([
                {
                    id: 1,
                    title: 'a, "b"\nc',
                    at: new Date('2026-12-19T20:00:00.000Z'),
                    meta: { k: 1 },
                    gone: null,
                },
            ]);
            expect(csv).toBe(
                '\uFEFFid,title,at,meta,gone\r\n1,"a, ""b""\nc",2026-12-19T20:00:00.000Z,"{""k"":1}",\r\n',
            );
        });

        it.each([
            ['=1+1', "'=1+1"],
            ['+1', "'+1"],
            ['-1', "'-1"],
            ['@sum', "'@sum"],
            ['ok', 'ok'],
        ])('text %s becomes %s', (title, cell) => {
            expect(util.csv([{ title }])).toBe(`\uFEFFtitle\r\n${cell}\r\n`);
        });

        it('keeps negative numbers as numbers', () => {
            expect(util.csv([{ n: -1 }])).toBe('\uFEFFn\r\n-1\r\n');
        });

        it('writes an empty table as an empty file', () => {
            expect(util.csv([])).toBe('');
        });
    });

    describe('zip', () => {
        it('stores each file so its central directory, local header and deflated data read back', () => {
            const files = [
                { name: 'tasks.csv', data: Buffer.from('id\r\n1\r\n') },
                { name: 'empty.csv', data: Buffer.alloc(0) },
            ];
            const zip = Buffer.concat([...util.zip(files)]);

            const end = zip.length - 22;
            expect(zip.readUInt32LE(end)).toBe(0x06054b50);
            expect(zip.readUInt16LE(end + 10)).toBe(2);
            let at = zip.readUInt32LE(end + 16);
            expect(at + zip.readUInt32LE(end + 12)).toBe(end);
            for (const { name, data } of files) {
                expect(zip.readUInt32LE(at)).toBe(0x02014b50);
                const nameLength = zip.readUInt16LE(at + 28);
                expect(
                    zip.toString('utf8', at + 46, at + 46 + nameLength),
                ).toBe(name);
                const local = zip.readUInt32LE(at + 42);
                expect(zip.readUInt32LE(local)).toBe(0x04034b50);
                const start = local + 30 + zip.readUInt16LE(local + 26);
                const size = zip.readUInt32LE(local + 18);
                expect(
                    inflateRawSync(zip.subarray(start, start + size)),
                ).toEqual(data);
                at += 46 + nameLength;
            }
        });
    });
});
