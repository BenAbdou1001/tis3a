import { Module } from '@nestjs/common';
import { createRemoteJWKSet } from 'jose';
import { ClockModule } from '@common/clock/clock.module';
import {
    TokenGoogleJwksToken,
    TokenGoogleJwksUrl,
    TokenGoogleTimeoutMs,
} from '@common/token/constants/token.constant';
import { TokenGoogleService } from '@common/token/services/token.google.service';
import { TokenService } from '@common/token/services/token.service';
import { TokenPasswordUtil } from '@common/token/utils/token.password.util';

@Module({
    imports: [ClockModule],
    providers: [
        TokenService,
        TokenGoogleService,
        TokenPasswordUtil,
        {
            provide: TokenGoogleJwksToken,
            useFactory: () =>
                createRemoteJWKSet(new URL(TokenGoogleJwksUrl), {
                    timeoutDuration: TokenGoogleTimeoutMs,
                }),
        },
    ],
    exports: [TokenService, TokenGoogleService, TokenPasswordUtil],
})
export class TokenModule {}
