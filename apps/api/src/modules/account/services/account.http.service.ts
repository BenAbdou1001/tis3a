import { Readable } from 'node:stream';
import { Injectable, StreamableFile } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ITokenConfig } from '@configs/token.config';
import { AccountDomain } from '@modules/account/domains/account.domain';
import type { AccountDeleteRequestDto } from '@modules/account/dtos/request/account.delete.request.dto';
import type { AccountExportRequestDto } from '@modules/account/dtos/request/account.export.request.dto';
import type { IAccountCookieWriter } from '@modules/account/interfaces/account.interface';
import { AccountUtil } from '@modules/account/utils/account.util';
import { AuthUtil } from '@modules/auth/utils/auth.util';

@Injectable()
export class AccountHttpService {
    private readonly secure: boolean;

    constructor(
        configService: ConfigService,
        private readonly accountDomain: AccountDomain,
        private readonly accountUtil: AccountUtil,
        private readonly authUtil: AuthUtil,
    ) {
        this.secure = configService
            .getOrThrow<ITokenConfig>('token')
            .apiOrigin.startsWith('https:');
    }

    /** FR-02, FR-03: streams `tis3a-export-<date>.json`, or `.zip` with one CSV per table. */
    async export(
        userId: string,
        { format }: AccountExportRequestDto,
    ): Promise<StreamableFile> {
        const { date, tables } = await this.accountDomain.exportOf(userId);
        if (format === 'json') {
            return new StreamableFile(
                Readable.from(this.accountUtil.json(tables)),
                {
                    type: 'application/json; charset=utf-8',
                    disposition: `attachment; filename=tis3a-export-${date}.json`,
                },
            );
        }
        const files = Object.entries(tables).map(([name, rows]) => ({
            name: `${name}.csv`,
            data: Buffer.from(this.accountUtil.csv(rows), 'utf8'),
        }));

        return new StreamableFile(Readable.from(this.accountUtil.zip(files)), {
            type: 'application/zip',
            disposition: `attachment; filename=tis3a-export-${date}.zip`,
        });
    }

    async startFresh(
        userId: string,
        { confirmation }: AccountDeleteRequestDto,
    ): Promise<void> {
        await this.accountDomain.startFresh(userId, confirmation);
    }

    /** FR-04: deletes the account, then clears the web session cookies (a mobile client simply has none). */
    async delete(
        userId: string,
        { confirmation }: AccountDeleteRequestDto,
        response: IAccountCookieWriter,
    ): Promise<void> {
        await this.accountDomain.delete(userId, confirmation);
        for (const { name, options } of this.authUtil.clearedSessionCookies(
            this.secure,
        )) {
            response.clearCookie(name, options);
        }
    }
}
