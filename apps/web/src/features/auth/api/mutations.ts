import { useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  AuthLoginRequest,
  AuthRegisterRequest,
  AuthSessionResponse,
} from '@tis3a/contracts'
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
