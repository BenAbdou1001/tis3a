import { createHash, randomBytes } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { errors, jwtVerify } from 'jose';
import type { JWTVerifyGetKey } from 'jose';
import {
    TokenGoogleAuthUrl,
    TokenGoogleCallbackPath,
    TokenGoogleIssuers,
    TokenGoogleJwksToken,
    TokenGoogleTimeoutMs,
    TokenGoogleTokenUrl,
} from '@common/token/constants/token.constant';
import { TokenGoogleUnavailableException } from '@common/token/exceptions/token.google-unavailable.exception';
import { TokenInvalidException } from '@common/token/exceptions/token.invalid.exception';
import type {
    ITokenGoogleProfile,
    ITokenPkcePair,
} from '@common/token/interfaces/token.interface';
import type { ITokenConfig } from '@configs/token.config';

@Injectable()
export class TokenGoogleService {
    private readonly config: ITokenConfig;

    constructor(
        configService: ConfigService,
        @Inject(TokenGoogleJwksToken) private readonly jwks: JWTVerifyGetKey,
    ) {
        this.config = configService.getOrThrow<ITokenConfig>('token');
    }

    private redirectUri(): string {
        return new URL(TokenGoogleCallbackPath, this.config.apiOrigin).href;
    }

    private requireWeb(): { id: string; secret: string } {
        const { webClientId, webClientSecret } = this.config.google;
        if (!webClientId || !webClientSecret) {
            throw new TokenGoogleUnavailableException();
        }

        return { id: webClientId, secret: webClientSecret };
    }

    createPkcePair(): ITokenPkcePair {
        const verifier = randomBytes(32).toString('base64url');
        const challenge = createHash('sha256')
            .update(verifier)
            .digest('base64url');

        return { verifier, challenge };
    }

    createState(): string {
        return randomBytes(16).toString('base64url');
    }

    buildAuthorizationUrl(state: string, challenge: string): string {
        const url = new URL(TokenGoogleAuthUrl);
        url.search = new URLSearchParams({
            client_id: this.requireWeb().id,
            redirect_uri: this.redirectUri(),
            response_type: 'code',
            scope: 'openid email profile',
            prompt: 'select_account',
            state,
            code_challenge: challenge,
            code_challenge_method: 'S256',
        }).toString();

        return url.toString();
    }

    /** Exchanges an authorization code for the ID token. */
    async exchangeCode(code: string, verifier: string): Promise<string> {
        const web = this.requireWeb();
        let response: Response;
        try {
            response = await fetch(TokenGoogleTokenUrl, {
                method: 'POST',
                headers: {
                    'content-type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                    code,
                    client_id: web.id,
                    client_secret: web.secret,
                    redirect_uri: this.redirectUri(),
                    grant_type: 'authorization_code',
                    code_verifier: verifier,
                }),
                signal: AbortSignal.timeout(TokenGoogleTimeoutMs),
            });
        } catch (error) {
            throw new TokenGoogleUnavailableException(error);
        }
        if (response.status >= 500) {
            throw new TokenGoogleUnavailableException();
        }
        if (!response.ok) {
            throw new TokenInvalidException('Google refused the code');
        }
        const body = (await response.json().catch(() => null)) as {
            id_token?: unknown;
        } | null;
        if (typeof body?.id_token !== 'string') {
            throw new TokenGoogleUnavailableException();
        }

        return body.id_token;
    }

    /** Verifies signature, issuer, expiry and audience (any configured client id). */
    async verifyIdToken(idToken: string): Promise<ITokenGoogleProfile> {
        if (this.config.google.audiences.length === 0) {
            throw new TokenGoogleUnavailableException();
        }
        try {
            const { payload } = await jwtVerify(idToken, this.jwks, {
                algorithms: ['RS256'],
                issuer: TokenGoogleIssuers,
                audience: this.config.google.audiences,
                requiredClaims: ['sub', 'exp'],
            });
            if (typeof payload.email !== 'string' || !payload.sub) {
                throw new TokenInvalidException('Google token has no email');
            }

            return {
                sub: payload.sub,
                email: payload.email,
                emailVerified: payload.email_verified === true,
                name:
                    typeof payload.name === 'string' ? payload.name : undefined,
                picture:
                    typeof payload.picture === 'string'
                        ? payload.picture
                        : undefined,
            };
        } catch (error) {
            if (error instanceof TokenInvalidException) {
                throw error;
            }
            // Bad token vs. JWKS fetch failure
            if (
                error instanceof errors.JWTClaimValidationFailed ||
                error instanceof errors.JWTExpired ||
                error instanceof errors.JWSSignatureVerificationFailed ||
                error instanceof errors.JWSInvalid ||
                error instanceof errors.JWTInvalid ||
                error instanceof errors.JWKSNoMatchingKey ||
                error instanceof errors.JOSEAlgNotAllowed
            ) {
                throw new TokenInvalidException(undefined, error);
            }
            throw new TokenGoogleUnavailableException(error);
        }
    }
}
