import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type {
  AccountExportFormat,
  BlockSettingDto,
  MeSettingsUpdateRequest,
} from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { saveFile } from '@/shared/lib/save-file'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import { toast } from '@/shared/stores/toast-store'
import { toAvatarJpeg } from '../lib/avatar-image'
import { settingsKeys, staleAfterSettings, staleAfterWeekChange } from './keys'
import { settingsService } from './service'

function useRefreshAfterSettings() {
  const queryClient = useQueryClient()
  return (weekChanged = false) => {
    for (const queryKey of [
      ...staleAfterSettings,
      ...(weekChanged ? staleAfterWeekChange : []),
    ]) {
      void queryClient.invalidateQueries({ queryKey })
    }
  }
}

/** One or more fields of `PUT /v1/me/settings`: location, method, the mosque's minutes, week start, days off, target… */
export const useSaveSettings = () => {
  const refresh = useRefreshAfterSettings()
  return useMutation({
    mutationFn: (body: MeSettingsUpdateRequest) =>
      settingsService.saveSettings(body),
    // One at a time: two quick picks are saved in the order they were made.
    scope: { id: 'settings' },
    onSuccess: (_data, body) =>
      refresh(body.weekStartDow !== undefined || body.daysOff !== undefined),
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

/** The display name (`PATCH /v1/me`). */
export const useRenameAccount = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (displayName: string) =>
      settingsService.updateMe({ displayName }),
    onSuccess: () => {
      toast(t('settings.account.nameSaved'))
      return queryClient.invalidateQueries({ queryKey: settingsKeys.me })
    },
  })
}

/** A picked picture file, cropped to a square here, or `null` to remove the picture. */
export const useSaveAvatar = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File | null) =>
      file
        ? settingsService.saveAvatar({ image: await toAvatarJpeg(file) })
        : settingsService.removeAvatar(),
    onSuccess: (_me, file) => {
      toast(
        t(
          file
            ? 'settings.account.photoSaved'
            : 'settings.account.photoRemoved',
        ),
      )
      return queryClient.invalidateQueries({ queryKey: settingsKeys.me })
    },
  })
}

const EXPORT_FILE = { json: 'tis3a-export.json', csv: 'tis3a-export.zip' }

/** Every row the user owns, downloaded as one JSON file or a zip of CSVs. */
export const useExportData = () =>
  useMutation({
    mutationFn: (format: AccountExportFormat) =>
      settingsService.exportData(format),
    onSuccess: (blob, format) => {
      saveFile(new File([blob], EXPORT_FILE[format], { type: blob.type }))
      toast(t('settings.data.exported'))
    },
  })

/** Deletes all the user made. The new document forgets it too: the cache and what was typed for a plan or a review. */
export const useStartFresh = () =>
  useMutation({
    mutationFn: (confirmation: string) =>
      settingsService.startFresh({ confirmation }),
    onSuccess: () => {
      useFirstWeekStore.getState().reset()
      window.location.assign('/onboarding')
    },
  })

/** Deletes the account; the API clears the cookies, the cache is emptied and the user lands on `/`. */
export const useDeleteAccount = () => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (confirmation: string) =>
      settingsService.deleteAccount({ confirmation }),
    onSuccess: async () => {
      // Empty first: the landing guard must not see the old user, and no page may show their data again.
      queryClient.clear()
      useFirstWeekStore.getState().reset()
      await navigate({ to: '/' })
    },
  })
}
