import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type {
  AuthLoginRequest,
  AuthRegisterRequest,
  AuthResetPasswordRequest,
  AuthSessionResponse,
} from '@tis3a/contracts'
import { errorMessage } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { authKeys } from './keys'
import { authService } from './service'

// The answer already carries the signed-in user, so `me` is filled from it instead of fetched again.
function useSessionMutation<Values>(
  call: (values: Values) => Promise<AuthSessionResponse>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: call,
    onSuccess: ({ user }) => queryClient.setQueryData(authKeys.me, user),
  })
}

export const useLogin = () =>
  useSessionMutation((values: Omit<AuthLoginRequest, 'client'>) =>
    authService.login({ ...values, client: 'web' }),
  )

export const useRegister = () =>
  useSessionMutation((values: Omit<AuthRegisterRequest, 'client'>) =>
    authService.register({ ...values, client: 'web' }),
  )

export const useResetPassword = (token: string) =>
  useSessionMutation((values: Pick<AuthResetPasswordRequest, 'password'>) =>
    authService.resetPassword({ ...values, token, client: 'web' }),
  )

export const useForgotPassword = () =>
  useMutation({ mutationFn: authService.forgotPassword })

export const useVerifyEmail = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (token: string) => authService.verifyEmail({ token }),
    // Drops the cached user so the Settings banner reads the verified state.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authKeys.me }),
  })
}

export const useLogout = () => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: () => authService.logout({ client: 'web' }),
    onSuccess: async () => {
      // Empty first: the landing guard must not see the old user, and no page may show their data again.
      queryClient.clear()
      await navigate({ to: '/' })
    },
    onError: (error) => toast(errorMessage(error)),
  })
}
