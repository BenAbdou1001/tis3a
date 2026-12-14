import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { jwtVerify, SignJWT } from 'jose';
import { ClockService } from '@common/clock/services/clock.service';
import { TokenIssuer } from '@common/token/constants/token.constant';
import { TokenInvalidException } from '@common/token/exceptions/token.invalid.exception';
import type { ITokenRefresh } from '@common/token/interfaces/token.interface';
import type { ITokenConfig } from '@configs/token.config';

@Injectable()
export class TokenService {
    private readonly secret: Uint8Array;
    private readonly accessTtl: number;
    private readonly refreshTtl: number;

    constructor(
        configService: ConfigService,
        private readonly clockService: ClockService,
    ) {
        const config = configService.getOrThrow<ITokenConfig>('token');
        this.secret = new TextEncoder().encode(config.jwtSecret);
        this.accessTtl = config.accessTtl;
        this.refreshTtl = config.refreshTtl;
    }

    /** Signs an HS256 access token for a user id. */
    async signAccessToken(userId: string): Promise<string> {
        const iat = Math.floor(this.clockService.now().getTime() / 1000);

        return new SignJWT({})
            .setProtectedHeader({ alg: 'HS256' })
            .setSubject(userId)
            .setIssuer(TokenIssuer)
            .setIssuedAt(iat)
            .setExpirationTime(iat + this.accessTtl)
            .sign(this.secret);
    }

    /** Returns the user id, or throws TokenInvalidException for a forged, expired or foreign token. */
    async verifyAccessToken(token: string): Promise<string> {
        try {
            const { payload } = await jwtVerify(token, this.secret, {
                algorithms: ['HS256'],
                issuer: TokenIssuer,
                requiredClaims: ['sub', 'iat', 'exp'],
                currentDate: this.clockService.now(),
            });
            if (!payload.sub) {
                throw new TokenInvalidException();
            }

            return payload.sub;
        } catch (error) {
            throw error instanceof TokenInvalidException
                ? error
                : new TokenInvalidException(undefined, error);
        }
    }

    /** Mints an opaque 32-byte token that lives `ttlSeconds`; only its hash is stored. */
    mintToken(ttlSeconds: number): ITokenRefresh {
        const token = randomBytes(32).toString('base64url');

        return {
            token,
            hash: this.hashToken(token),
            expiresAt: new Date(
                this.clockService.now().getTime() + ttlSeconds * 1000,
            ),
        };
    }

    /** Mints an opaque refresh token. */
    mintRefreshToken(): ITokenRefresh {
        return this.mintToken(this.refreshTtl);
    }

    /** sha256 hex of an opaque token (refresh, reset, verification). */
    hashToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }
}
