export const appShellKeys = {
  all: ['app-shell'] as const,
  lists: () => [...appShellKeys.all, 'list'] as const,
  details: () => [...appShellKeys.all, 'detail'] as const,
  detail: (id: string) => [...appShellKeys.details(), id] as const,
}
