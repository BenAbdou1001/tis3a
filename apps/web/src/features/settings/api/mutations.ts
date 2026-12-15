import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { BlockSettingDto, MeSettingsUpdateRequest } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { settingsKeys, staleAfterSettings } from './keys'
import { settingsService } from './service'

function useRefreshAfterSettings() {
  const queryClient = useQueryClient()
  return () => {
    for (const queryKey of staleAfterSettings) {
      void queryClient.invalidateQueries({ queryKey })
    }
  }
}

/** One or more fields of `PUT /v1/me/settings`: location, method, Asr method, week start, target, theme. */
export const useSaveSettings = () => {
  const refresh = useRefreshAfterSettings()
  return useMutation({
    mutationFn: (body: MeSettingsUpdateRequest) =>
      settingsService.saveSettings(body),
    onSuccess: refresh,
  })
}

/** All ten blocks at once. The toggle moves first; a failure puts it back. */
export const useSaveBlocks = () => {
  const queryClient = useQueryClient()
  const refresh = useRefreshAfterSettings()
  return useMutation({
    mutationFn: (blocks: BlockSettingDto[]) =>
      settingsService.saveBlocks({ blocks }),
    onMutate: async (blocks) => {
      await queryClient.cancelQueries({ queryKey: settingsKeys.blocks() })
      const previous = queryClient.getQueryData<BlockSettingDto[]>(
        settingsKeys.blocks(),
      )
      queryClient.setQueryData(settingsKeys.blocks(), blocks)
      return { previous }
    },
    onError: (_error, _blocks, context) => {
      queryClient.setQueryData(settingsKeys.blocks(), context?.previous)
      toast(t('common.failed'))
    },
    onSuccess: () => {
      toast(t('settings.day.applied'))
      refresh()
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: settingsKeys.blocks() }),
  })
}
