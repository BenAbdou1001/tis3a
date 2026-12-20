import { crc32, deflateRawSync } from 'node:zlib';
import { Injectable } from '@nestjs/common';
import type { IDatabaseTableRows } from '@common/database/interfaces/database.interface';

/** Starts a cell that a spreadsheet would run as a formula. */
const FormulaStart = /^[=+\-@\t\r]/;
/** DOS date of 1980-01-01, the earliest a zip entry can carry. */
const ZipDate = (0 << 9) | (1 << 5) | 1;

function cell(value: unknown): string {
    if (value === null || value === undefined) {
        return '';
    }
    let text: string;
    if (value instanceof Date) {
        text = value.toISOString();
    } else if (typeof value === 'string') {
        text = FormulaStart.test(value) ? `'${value}` : value;
    } else if (typeof value === 'number' || typeof value === 'boolean') {
        text = String(value);
    } else {
        text = JSON.stringify(value);
    }

    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function uint16(value: number): Buffer {
    const buffer = Buffer.alloc(2);
    buffer.writeUInt16LE(value);

    return buffer;
}

function uint32(value: number): Buffer {
    const buffer = Buffer.alloc(4);
    buffer.writeUInt32LE(value);

    return buffer;
}

@Injectable()
export class AccountUtil {
    /** FR-02: one JSON object `{ table: rows }`, yielded table by table. */
    *json(tables: IDatabaseTableRows): Generator<string> {
        let separator = '{';
        for (const [name, rows] of Object.entries(tables)) {
            yield `${separator}${JSON.stringify(name)}:${JSON.stringify(rows)}`;
            separator = ',';
        }
        yield separator === '{' ? '{}' : '}';
    }

    /**
     * RFC 4180 CSV with a BOM (spreadsheets then read Arabic as UTF-8). Text that starts like a formula is prefixed
     * with `'` so a spreadsheet shows it instead of running it. An empty table is an empty file.
     */
    csv(rows: Record<string, unknown>[]): string {
        const first = rows[0];
        if (!first) {
            return '';
        }
        const columns = Object.keys(first);
        const lines = [
            columns,
            ...rows.map(row => columns.map(column => row[column])),
        ].map(values => values.map(value => cell(value)).join(','));

        return `\uFEFF${lines.join('\r\n')}\r\n`;
    }

    /** FR-02: a zip (deflate, UTF-8 names) of the given files, yielded entry by entry, then the central directory. */
    *zip(files: { name: string; data: Buffer }[]): Generator<Buffer> {
        const central: Buffer[] = [];
        let offset = 0;
        for (const { name, data } of files) {
            const fileName = Buffer.from(name, 'utf8');
            const packed = deflateRawSync(data);
            // Fields shared by the local header and the central directory: version, flags, method, time, date, crc, sizes.
            const common = Buffer.alloc(26);
            common.writeUInt16LE(20, 0);
            common.writeUInt16LE(0x0800, 2);
            common.writeUInt16LE(8, 4);
            common.writeUInt16LE(0, 6);
            common.writeUInt16LE(ZipDate, 8);
            common.writeUInt32LE(crc32(data), 10);
            common.writeUInt32LE(packed.length, 14);
            common.writeUInt32LE(data.length, 18);
            common.writeUInt16LE(fileName.length, 22);
            common.writeUInt16LE(0, 24);
            const local = Buffer.concat([uint32(0x04034b50), common, fileName]);
            yield local;
            yield packed;

            // Comment length, disk, attributes: zero; then where the local header starts.
            const tail = Buffer.alloc(14);
            tail.writeUInt32LE(offset, 10);
            central.push(
                Buffer.concat([
                    uint32(0x02014b50),
                    uint16(20),
                    common,
                    tail,
                    fileName,
                ]),
            );
            offset += local.length + packed.length;
        }
        const directory = Buffer.concat(central);
        const end = Buffer.alloc(22);
        end.writeUInt32LE(0x06054b50, 0);
        end.writeUInt16LE(files.length, 8);
        end.writeUInt16LE(files.length, 10);
        end.writeUInt32LE(directory.length, 12);
        end.writeUInt32LE(offset, 16);
        yield directory;
        yield end;
    }
}
