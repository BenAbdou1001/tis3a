import type { MeDto } from './users.js'

export const AUTH_CLIENTS = ['web', 'mobile'] as const
export type AuthClient = (typeof AUTH_CLIENTS)[number]

/** Body of POST /v1/auth/register. */
export interface AuthRegisterRequest {
  email: string
  /** 10–128 characters. */
  password: string
  /** 1–80 characters. */
  displayName: string
  client: AuthClient
}

/** Body of POST /v1/auth/login. */
export interface AuthLoginRequest {
  email: string
  password: string
  client: AuthClient
}

/** Body of POST /v1/auth/refresh. Web reads the `tis3a_rt` cookie; mobile sends `refreshToken`. */
export interface AuthRefreshRequest {
  client: AuthClient
  refreshToken?: string
}

/** Body of POST /v1/auth/logout. Same transport as refresh. */
export interface AuthLogoutRequest {
  client: AuthClient
  refreshToken?: string
}

/** Body of POST /v1/auth/google/token: the Google ID token the mobile app obtained. */
export interface AuthGoogleTokenRequest {
  idToken: string
}

/** Tokens returned in the body for the mobile client only. */
export interface AuthTokensDto {
  accessToken: string
  refreshToken: string
}

/** Answer of register, login and refresh. `tokens` is null for the web client (cookies carry them). */
export interface AuthSessionResponse {
  user: MeDto
  tokens: AuthTokensDto | null
}
