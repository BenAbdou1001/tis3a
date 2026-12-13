import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';

const N = 2 ** 15;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
// scrypt needs 128 * N * r bytes (32 MiB), which is exactly Node's default limit
const MAX_MEMORY = 64 * 1024 * 1024;
// Verified when no usable hash exists so an unknown email costs the same time
const DUMMY_SALT = Buffer.alloc(SALT_LENGTH, 1);

function derive(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        scrypt(
            password.normalize('NFKC'),
            salt,
            KEY_LENGTH,
            { N, r: R, p: P, maxmem: MAX_MEMORY },
            (error, key) => (error ? reject(error) : resolve(key)),
        );
    });
}

/**
 * Password hashing with scrypt. Format: `scrypt$<salt base64url>$<key base64url>`.
 * @public
 */
@Injectable()
export class TokenPasswordUtil {
    async hash(password: string): Promise<string> {
        const salt = randomBytes(SALT_LENGTH);
        const key = await derive(password, salt);

        return `scrypt$${salt.toString('base64url')}$${key.toString('base64url')}`;
    }

    /** Constant time; a missing or malformed hash is verified against a dummy and answers false. */
    async verify(
        password: string,
        stored: string | null | undefined,
    ): Promise<boolean> {
        const parts = stored?.split('$');
        const valid = parts?.length === 3 && parts[0] === 'scrypt';
        const salt = valid ? Buffer.from(parts[1], 'base64url') : DUMMY_SALT;
        const expected = valid ? Buffer.from(parts[2], 'base64url') : null;
        const key = await derive(password, salt);

        return (
            expected !== null &&
            expected.length === key.length &&
            timingSafeEqual(expected, key)
        );
    }
}
