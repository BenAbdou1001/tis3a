import type {
  ApiResponse,
  AuthLoginRequest,
  AuthRegisterRequest,
  AuthSessionResponse,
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
}
