import { useLogout } from '../api/mutations'
import { useMe } from '../api/queries'

/** The signed-in user as the account menu needs them, with the way out. Nothing while there is no user. */
export function useAccount() {
  const { data: me } = useMe()
  const logout = useLogout()
  if (!me) {
    return undefined
  }
  return {
    id: me.id,
    name: me.displayName,
    email: me.email,
    avatarUrl: me.avatarUrl,
    onSignOut: () => logout.mutate(),
    signingOut: logout.isPending,
  }
}
