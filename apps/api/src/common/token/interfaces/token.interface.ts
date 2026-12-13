export interface ITokenRefresh {
    /** The opaque value sent to the client; never stored or logged. */
    token: string;
    /** sha256 hex of `token`; the only form that is stored. */
    hash: string;
    expiresAt: Date;
}

export interface ITokenPkcePair {
    verifier: string;
    challenge: string;
}

export interface ITokenGoogleProfile {
    sub: string;
    email: string;
    emailVerified: boolean;
    name?: string;
    picture?: string;
}
