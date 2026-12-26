import type {
  ApiResponse,
  AuthChangePasswordRequest,
  AuthForgotPasswordRequest,
  AuthLoginRequest,
  AuthLogoutRequest,
  AuthRegisterRequest,
  AuthResetPasswordRequest,
  AuthSessionResponse,
  AuthVerifyEmailRequest,
  MeDto,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'
import { ApiError } from '@/shared/types'

export const authService = {
  login: (body: AuthLoginRequest) =>
    apiClient
      .post<ApiResponse<AuthSessionResponse>>('/v1/auth/login', body)
      .then((res) => res.data.data),
  register: (body: AuthRegisterRequest) =>
    apiClient
      .post<ApiResponse<AuthSessionResponse>>('/v1/auth/register', body)
      .then((res) => res.data.data),
  forgotPassword: (body: AuthForgotPasswordRequest) =>
    apiClient.post('/v1/auth/password/forgot', body).then(() => undefined),
  resetPassword: (body: AuthResetPasswordRequest) =>
    apiClient
      .post<ApiResponse<AuthSessionResponse>>('/v1/auth/password/reset', body)
      .then((res) => res.data.data),
  changePassword: (body: AuthChangePasswordRequest) =>
    apiClient
      .put<ApiResponse<AuthSessionResponse>>('/v1/me/password', body)
      .then((res) => res.data.data),
  verifyEmail: (body: AuthVerifyEmailRequest) =>
    apiClient.post('/v1/auth/email/verify', body).then(() => undefined),
  /** Saves the interface language on the account (city names and other server text follow it). */
  saveLocale: (locale: string) =>
    apiClient
      .patch<ApiResponse<MeDto>>('/v1/me', { locale })
      .then((res) => res.data.data),
  logout: (body: AuthLogoutRequest) =>
    apiClient.post('/v1/auth/logout', body).then(() => undefined),
  /** The signed-in user, or `null` when there is none: no session (401 after the one refresh), or a session whose account is gone (404). */
  me: () =>
    apiClient
      .get<ApiResponse<MeDto>>('/v1/me', { quietAuth: true })
      .then((res) => res.data.data)
      .catch((error: unknown) => {
        if (
          error instanceof ApiError &&
          (error.status === 401 ||
            (error.module === 'users' && error.statusCodeKey === 'notFound'))
        ) {
          return null
        }
        throw error
      }),
}
