import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export interface ISmtpTestCredentials {
    key: string;
    cert: string;
}

let cached: ISmtpTestCredentials | null = null;

/**
 * A throwaway self-signed key and certificate for the fake SMTP server's STARTTLS, generated with openssl
 * on first use so no private key is ever committed (the pre-commit secret scan refuses one).
 */
export function smtpTestCredentials(): ISmtpTestCredentials {
    if (cached) {
        return cached;
    }
    const dir = mkdtempSync(join(tmpdir(), 'tis3a-smtp-'));
    try {
        const key = join(dir, 'key.pem');
        const cert = join(dir, 'cert.pem');
        execFileSync(
            'openssl',
            [
                'req',
                '-x509',
                '-newkey',
                'rsa:2048',
                '-nodes',
                '-keyout',
                key,
                '-out',
                cert,
                '-days',
                '1',
                '-subj',
                '/CN=localhost',
            ],
            { stdio: 'ignore' },
        );
        cached = {
            key: readFileSync(key, 'utf8'),
            cert: readFileSync(cert, 'utf8'),
        };
        return cached;
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}
