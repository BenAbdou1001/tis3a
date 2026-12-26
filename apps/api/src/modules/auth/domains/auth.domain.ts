import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { normalizeIp } from '@nestjs/throttler';
import type { AuthClient } from '@tis3a/contracts';
import { ClockService } from '@common/clock/services/clock.service';
import { DatabaseService } from '@common/database/services/database.service';
import { EMAIL_SENDER_TOKEN } from '@common/email/interfaces/email.interface';
import type { IEmailSender } from '@common/email/interfaces/email.interface';
import { TokenGoogleService } from '@common/token/services/token.google.service';
import { TokenService } from '@common/token/services/token.service';
import { TokenPasswordUtil } from '@common/token/utils/token.password.util';
import {
    AuthForgotMaxPerEmail,
    AuthForgotWindowMs,
    AuthLoginMaxFailuresPerEmail,
    AuthLoginTrackedMax,
    AuthLoginWindowMs,
    AuthResetTtlSeconds,
    AuthVerifyTtlSeconds,
} from '@modules/auth/constants/auth.constant';
import type { AuthChangePasswordRequestDto } from '@modules/auth/dtos/request/auth.change-password.request.dto';
import type { AuthLoginRequestDto } from '@modules/auth/dtos/request/auth.login.request.dto';
import type { AuthRegisterRequestDto } from '@modules/auth/dtos/request/auth.register.request.dto';
import type { AuthResetPasswordRequestDto } from '@modules/auth/dtos/request/auth.reset-password.request.dto';
import { AuthInvalidCredentialsException } from '@modules/auth/exceptions/auth.invalid-credentials.exception';
import { AuthPasswordIncorrectException } from '@modules/auth/exceptions/auth.password-incorrect.exception';
import { AuthRefreshInvalidException } from '@modules/auth/exceptions/auth.refresh-invalid.exception';
import { AuthRefreshReusedException } from '@modules/auth/exceptions/auth.refresh-reused.exception';
import { AuthTokenInvalidException } from '@modules/auth/exceptions/auth.token-invalid.exception';
import { AuthTooManyAttemptsException } from '@modules/auth/exceptions/auth.too-many-attempts.exception';
import { AuthUseGoogleException } from '@modules/auth/exceptions/auth.use-google.exception';
import type {
    IAuthEmail,
    IAuthGoogleStart,
    IAuthLoginFailures,
    IAuthSession,
    IAuthTokenPurpose,
} from '@modules/auth/interfaces/auth.interface';
import { AuthRepository } from '@modules/auth/repositories/auth.repository';
import { AuthEmailUtil } from '@modules/auth/utils/auth.email.util';
import { AuthUtil } from '@modules/auth/utils/auth.util';
import { UsersDomain } from '@modules/users/domains/users.domain';
import { UsersEmailTakenException } from '@modules/users/exceptions/users.email-taken.exception';
import type { IUsersWithSettings } from '@modules/users/interfaces/users.interface';

@Injectable()
export class AuthDomain {
    private readonly logger = new Logger(AuthDomain.name);
    // ponytail: per process; a restart or a second instance resets the counters. Move to a table if the API scales out.
    private readonly failures = new Map<string, IAuthLoginFailures>();
    // email → the normalized IP of its last successful login, which the per-email cap does not lock out
    private readonly lastGoodIp = new Map<string, string>();
    // ponytail: per process, like the login counters above. Move to a table if the API scales out.
    private readonly forgots = new Map<string, IAuthLoginFailures>();

    constructor(
        private readonly authRepository: AuthRepository,
        private readonly authUtil: AuthUtil,
        private readonly authEmailUtil: AuthEmailUtil,
        private readonly usersDomain: UsersDomain,
        private readonly tokenService: TokenService,
        private readonly tokenGoogleService: TokenGoogleService,
        private readonly tokenPasswordUtil: TokenPasswordUtil,
        private readonly clockService: ClockService,
        private readonly databaseService: DatabaseService,
        @Inject(EMAIL_SENDER_TOKEN)
        private readonly emailSender: IEmailSender,
    ) {}

    private recordFailure(
        key: string,
        counters = this.failures,
        windowMs = AuthLoginWindowMs,
    ): void {
        const nowMs = this.clockService.now().getTime();
        if (counters.size >= AuthLoginTrackedMax) {
            for (const [key, entry] of counters) {
                if (this.authUtil.isExpired(entry, nowMs, windowMs)) {
                    counters.delete(key);
                }
            }
        }
        counters.set(
            key,
            this.authUtil.registerFailure(counters.get(key), nowMs, windowMs),
        );
    }

    /** A fresh single-use token; the ones still open for the same purpose stop working. Returns the raw value for the link. */
    private async issueToken(
        userId: string,
        purpose: IAuthTokenPurpose,
        ttlSeconds: number,
    ): Promise<string> {
        const minted = this.tokenService.mintToken(ttlSeconds);
        const now = this.clockService.now();
        await this.databaseService.withTransaction(async tx => {
            await this.authRepository.voidOpenAuthTokens(
                userId,
                purpose,
                now,
                tx,
            );
            await this.authRepository.insertAuthToken(
                {
                    userId,
                    purpose,
                    tokenHash: minted.hash,
                    expiresAt: minted.expiresAt,
                },
                tx,
            );
        });

        return minted.token;
    }

    private async sendEmail(to: string, email: IAuthEmail): Promise<void> {
        const { success } = await this.emailSender.send({ to, ...email });
        if (!success) {
            throw new Error('The email provider did not accept the message');
        }
    }

    private async sendVerification(
        userId: string,
        email: string,
    ): Promise<void> {
        const token = await this.issueToken(
            userId,
            'email_verification',
            AuthVerifyTtlSeconds,
        );
        await this.sendEmail(
            email,
            this.authEmailUtil.emailVerification(token),
        );
    }

    private async sendPasswordReset(email: string): Promise<void> {
        const found = await this.usersDomain.findOneByEmail(email);
        if (!found) {
            return;
        }
        const token = await this.issueToken(
            found.user.id,
            'password_reset',
            AuthResetTtlSeconds,
        );
        await this.sendEmail(email, this.authEmailUtil.passwordReset(token));
    }

    private rememberGoodIp(email: string, ip: string): void {
        // re-inserted so the Map's order is least recently used first, and the oldest entry is the one dropped
        this.lastGoodIp.delete(email);
        this.lastGoodIp.set(email, ip);
        if (this.lastGoodIp.size > AuthLoginTrackedMax) {
            const oldest = this.lastGoodIp.keys().next().value;
            if (oldest !== undefined) {
                this.lastGoodIp.delete(oldest);
            }
        }
    }

    private async signInWithGoogle(
        idToken: string,
        clientKind: AuthClient,
        userAgent: string | null,
    ): Promise<IAuthSession> {
        const profile = await this.tokenGoogleService.verifyIdToken(idToken);
        const user = await this.usersDomain.resolveGoogleUser(
            this.authUtil.googleProfile(profile),
        );

        return this.startSession(user, clientKind, userAgent);
    }

    private async startSession(
        user: IUsersWithSettings,
        clientKind: AuthClient,
        userAgent: string | null,
    ): Promise<IAuthSession> {
        const refresh = this.tokenService.mintRefreshToken();
        await this.authRepository.insertRefreshToken({
            userId: user.user.id,
            familyId: randomUUID(),
            tokenHash: refresh.hash,
            clientKind,
            userAgent,
            expiresAt: refresh.expiresAt,
        });

        return {
            user,
            accessToken: await this.tokenService.signAccessToken(user.user.id),
            refreshToken: refresh.token,
        };
    }

    async register(
        body: AuthRegisterRequestDto,
        userAgent: string | null,
    ): Promise<IAuthSession> {
        const { client: clientKind } = body;
        const existing = await this.usersDomain.findOneByEmail(body.email);
        if (existing) {
            throw existing.user.passwordHash === null
                ? new AuthUseGoogleException()
                : new UsersEmailTakenException();
        }
        const user = await this.usersDomain.createWithPassword({
            email: body.email,
            displayName: body.displayName,
            passwordHash: await this.tokenPasswordUtil.hash(body.password),
        });
        try {
            await this.sendVerification(user.user.id, user.user.email);
        } catch (error) {
            // the account exists; a lost email must not fail the sign-up
            this.logger.warn(
                `Verification email failed for user ${user.user.id}: ${error instanceof Error ? error.name : 'unknown error'}`,
            );
        }

        return this.startSession(user, clientKind, userAgent);
    }

    async login(
        body: AuthLoginRequestDto,
        userAgent: string | null,
        ip: string,
    ): Promise<IAuthSession> {
        const { client: clientKind } = body;
        const nowMs = this.clockService.now().getTime();
        // per (email, IP) so a stranger elsewhere cannot lock the owner out; per email, looser, so many IPs still hit a cap
        // normalizeIp: IPv4-mapped to IPv4, IPv6 grouped by /64, so one host cannot rotate addresses inside its own subnet
        const clientIp = normalizeIp(ip);
        const ipKey = `${body.email}|${clientIp}`;
        const knownIp = this.lastGoodIp.get(body.email) === clientIp;
        const retryAfter = Math.max(
            this.authUtil.retryAfterSeconds(this.failures.get(ipKey), nowMs),
            knownIp
                ? 0
                : this.authUtil.retryAfterSeconds(
                      this.failures.get(body.email),
                      nowMs,
                      AuthLoginMaxFailuresPerEmail,
                  ),
        );
        if (retryAfter > 0) {
            throw new AuthTooManyAttemptsException(retryAfter);
        }
        // reserved before the async hash, in the same tick as the check: parallel guesses cannot all slip past the lock
        this.recordFailure(ipKey);
        this.recordFailure(body.email);
        const found = await this.usersDomain.findOneByEmail(body.email);
        if (found && found.user.passwordHash === null) {
            throw new AuthUseGoogleException();
        }
        // an unknown email still pays for one hash, so timing does not tell it apart
        const valid = await this.tokenPasswordUtil.verify(
            body.password,
            found?.user.passwordHash,
        );
        if (!found || !valid) {
            throw new AuthInvalidCredentialsException();
        }
        this.failures.delete(ipKey);
        this.rememberGoodIp(body.email, clientIp);

        return this.startSession(found, clientKind, userAgent);
    }

    /**
     * Counts every address the same, known or not, and sends nothing for an unknown one.
     * The send is not awaited: an unknown email must cost the same time as a known one.
     */
    async forgotPassword(email: string): Promise<void> {
        const nowMs = this.clockService.now().getTime();
        const retryAfter = this.authUtil.retryAfterSeconds(
            this.forgots.get(email),
            nowMs,
            AuthForgotMaxPerEmail,
            AuthForgotWindowMs,
        );
        if (retryAfter > 0) {
            throw new AuthTooManyAttemptsException(
                retryAfter,
                'Too many password reset requests',
            );
        }
        this.recordFailure(email, this.forgots, AuthForgotWindowMs);
        void this.sendPasswordReset(email).catch((error: unknown) => {
            this.logger.warn(
                `Password reset email failed: ${error instanceof Error ? error.name : 'unknown error'}`,
            );
        });
    }

    /**
     * Uses the token once, sets the password, ends every session of the user and signs them in.
     * A reset link proves the inbox, so it also verifies the email.
     */
    async resetPassword(
        body: AuthResetPasswordRequestDto,
        userAgent: string | null,
    ): Promise<IAuthSession> {
        const { client: clientKind } = body;
        const tokenHash = this.tokenService.hashToken(body.token);
        const now = this.clockService.now();
        const userId = await this.databaseService.withTransaction(async tx => {
            const used = await this.authRepository.consumeAuthToken(
                tokenHash,
                'password_reset',
                now,
                tx,
            );
            if (!used) {
                return null;
            }
            // hashed only for a valid token: a guessed token costs no scrypt
            const passwordHash = await this.tokenPasswordUtil.hash(
                body.password,
            );
            await this.usersDomain.setPassword(used.userId, passwordHash, tx);
            await this.usersDomain.markEmailVerified(used.userId, tx);
            await this.authRepository.revokeAllRefreshTokens(
                used.userId,
                now,
                tx,
            );

            return used.userId;
        });
        if (!userId) {
            throw new AuthTokenInvalidException();
        }

        return this.startSession(
            await this.usersDomain.getOneById(userId),
            clientKind,
            userAgent,
        );
    }

    /**
     * Asks for the current password again, so an open or stolen session is not enough to take the account. Ends every
     * session and every open reset link, then signs this client in. Wrong guesses are capped per user, like logins.
     */
    async changePassword(
        userId: string,
        body: AuthChangePasswordRequestDto,
        userAgent: string | null,
    ): Promise<IAuthSession> {
        const { client: clientKind } = body;
        const now = this.clockService.now();
        const key = `password|${userId}`;
        const retryAfter = this.authUtil.retryAfterSeconds(
            this.failures.get(key),
            now.getTime(),
        );
        if (retryAfter > 0) {
            throw new AuthTooManyAttemptsException(retryAfter);
        }
        // reserved before the async hash, as in `login`
        this.recordFailure(key);
        const found = await this.usersDomain.getOneById(userId);
        if (found.user.passwordHash === null) {
            throw new AuthUseGoogleException();
        }
        const valid = await this.tokenPasswordUtil.verify(
            body.currentPassword,
            found.user.passwordHash,
        );
        if (!valid) {
            throw new AuthPasswordIncorrectException();
        }
        this.failures.delete(key);
        const passwordHash = await this.tokenPasswordUtil.hash(
            body.newPassword,
        );
        await this.databaseService.withTransaction(async tx => {
            await this.usersDomain.setPassword(userId, passwordHash, tx);
            await this.authRepository.voidOpenAuthTokens(
                userId,
                'password_reset',
                now,
                tx,
            );
            await this.authRepository.revokeAllRefreshTokens(userId, now, tx);
        });

        return this.startSession(found, clientKind, userAgent);
    }

    async verifyEmail(token: string): Promise<void> {
        const tokenHash = this.tokenService.hashToken(token);
        const now = this.clockService.now();
        const verified = await this.databaseService.withTransaction(
            async tx => {
                const used = await this.authRepository.consumeAuthToken(
                    tokenHash,
                    'email_verification',
                    now,
                    tx,
                );
                if (!used) {
                    return false;
                }
                await this.usersDomain.markEmailVerified(used.userId, tx);

                return true;
            },
        );
        if (!verified) {
            throw new AuthTokenInvalidException();
        }
    }

    /** Rotates inside the family; a revoked token (reuse or a lost race) revokes the whole family. */
    async refresh(
        client: AuthClient,
        presented: string | undefined,
        userAgent: string | null,
    ): Promise<IAuthSession> {
        if (!presented) {
            throw new AuthRefreshInvalidException();
        }
        const hash = this.tokenService.hashToken(presented);
        const now = this.clockService.now();
        const next = this.tokenService.mintRefreshToken();
        const previous = await this.databaseService.withTransaction(
            async tx => {
                const revoked =
                    await this.authRepository.revokeActiveRefreshToken(
                        hash,
                        now,
                        tx,
                    );
                if (revoked) {
                    await this.authRepository.insertRefreshToken(
                        {
                            userId: revoked.userId,
                            familyId: revoked.familyId,
                            tokenHash: next.hash,
                            clientKind: client,
                            userAgent,
                            expiresAt: next.expiresAt,
                        },
                        tx,
                    );
                }

                return revoked;
            },
        );
        if (!previous) {
            const known =
                await this.authRepository.findOneRefreshTokenByHash(hash);
            if (known?.revokedAt) {
                await this.authRepository.revokeFamily(
                    known.userId,
                    known.familyId,
                    now,
                );
                throw new AuthRefreshReusedException();
            }
            throw new AuthRefreshInvalidException();
        }

        return {
            user: await this.usersDomain.getOneById(previous.userId),
            accessToken: await this.tokenService.signAccessToken(
                previous.userId,
            ),
            refreshToken: next.token,
        };
    }

    /** Idempotent: an unknown or missing token is a sign-out already. */
    async logout(presented: string | undefined): Promise<void> {
        if (!presented) {
            return;
        }
        const known = await this.authRepository.findOneRefreshTokenByHash(
            this.tokenService.hashToken(presented),
        );
        if (known) {
            await this.authRepository.revokeFamily(
                known.userId,
                known.familyId,
                this.clockService.now(),
            );
        }
    }

    /** Fresh state and PKCE pair for the redirect; Google not configured is a 503. */
    googleAuthorization(): IAuthGoogleStart {
        const state = this.tokenGoogleService.createState();
        const { verifier, challenge } =
            this.tokenGoogleService.createPkcePair();

        return {
            url: this.tokenGoogleService.buildAuthorizationUrl(
                state,
                challenge,
            ),
            cookie: `${state}.${verifier}`,
        };
    }

    /** Null for any failure (the browser goes back to the login page); a state mismatch never reaches Google. */
    async googleCallback(
        query: { code?: string; state?: string; error?: string },
        oauthCookie: string | undefined,
        userAgent: string | null,
    ): Promise<IAuthSession | null> {
        const pair = this.authUtil.parseOauthCookie(oauthCookie);
        if (
            query.error ||
            !query.code ||
            !pair ||
            !this.authUtil.stateMatches(query.state, pair.state)
        ) {
            return null;
        }
        try {
            const idToken = await this.tokenGoogleService.exchangeCode(
                query.code,
                pair.verifier,
            );

            return await this.signInWithGoogle(idToken, 'web', userAgent);
        } catch (error) {
            this.logger.warn(
                `Google sign-in failed: ${error instanceof Error ? error.name : 'unknown error'}`,
            );

            return null;
        }
    }

    /** Mobile: the app already holds a Google ID token. */
    async googleToken(
        idToken: string,
        userAgent: string | null,
    ): Promise<IAuthSession> {
        return this.signInWithGoogle(idToken, 'mobile', userAgent);
    }
}
