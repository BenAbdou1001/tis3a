import type {
  ApiResponse,
  AuthForgotPasswordRequest,
  AuthLoginRequest,
  AuthRegisterRequest,
  AuthResetPasswordRequest,
  AuthSessionResponse,
  AuthVerifyEmailRequest,
  MeDto,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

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
  verifyEmail: (body: AuthVerifyEmailRequest) =>
    apiClient.post('/v1/auth/email/verify', body).then(() => undefined),
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
}
