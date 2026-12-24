/** The page's tabs in order, as `?section=`; the first opens by default. */
export const SETTINGS_SECTIONS = ['day', 'areas', 'account'] as const

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]
