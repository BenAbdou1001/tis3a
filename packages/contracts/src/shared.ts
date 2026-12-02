// Cross-module enums and product constants. Values: guides/general/domain-rules.md, guides/backend/data-model.md.

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type Prayer = (typeof PRAYERS)[number]

/** The ten blocks of a day, in day order. */
export const BLOCKS = [
  'before_fajr',
  'after_fajr',
  'before_dhuhr',
  'after_dhuhr',
  'before_asr',
  'after_asr',
  'before_maghrib',
  'after_maghrib',
  'before_isha',
  'after_isha',
] as const
export type Block = (typeof BLOCKS)[number]

export const BLOCK_TYPES = ['focus', 'rest'] as const
export type BlockType = (typeof BLOCK_TYPES)[number]

export const SWATCHES = ['violet', 'slate', 'ochre', 'rose', 'forest', 'teal', 'brick', 'khaki'] as const
export type Swatch = (typeof SWATCHES)[number]

/** 0 = Monday … 6 = Sunday. */
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const
export type Weekday = (typeof WEEKDAYS)[number]

export const CALC_METHODS = [
  'isna',
  'mwl',
  'egyptian',
  'umm_al_qura',
  'karachi',
  'dubai',
  'kuwait',
  'qatar',
  'singapore',
  'turkey',
  'tehran',
  'moonsighting',
  'algeria',
] as const
export type CalcMethod = (typeof CALC_METHODS)[number]

export const MADHABS = ['shafi', 'hanafi'] as const
export type Madhab = (typeof MADHABS)[number]

export const HIGH_LAT_RULES = ['middle_of_the_night', 'seventh_of_the_night', 'twilight_angle'] as const
export type HighLatRule = (typeof HIGH_LAT_RULES)[number]

export const SCHEDULE_MODES = ['arrange', 'own'] as const
export type ScheduleMode = (typeof SCHEDULE_MODES)[number]

export const VERDICTS = ['achieved', 'partly', 'not'] as const
export type Verdict = (typeof VERDICTS)[number]

export const REMINDER_LEAD_MINUTES = [0, 5, 10, 15, 30] as const
export type ReminderLeadMinutes = (typeof REMINDER_LEAD_MINUTES)[number]

export const HABIT_MINUTES = [30, 60, 90] as const
export type HabitMinutes = (typeof HABIT_MINUTES)[number]

export const TIMER_TARGET_MINUTES = [30, 60, 90, 120] as const
export type TimerTargetMinutes = (typeof TIMER_TARGET_MINUTES)[number]

/** Points a week plan spreads across areas. */
export const FOCUS_POINTS = 9
/** 19 h. */
export const DEFAULT_WEEKLY_TARGET_MINUTES = 1140
/** No block runs inside the 30 minutes after an adhan. */
export const PRAYER_GAP_MINUTES = 30
/** A timer stopped under this many seconds saves nothing. */
export const MIN_SESSION_SECONDS = 300
export const MANUAL_LOG_MAX_DAYS_BACK = 7
export const GOAL_MIN_LENGTH = 10
export const CLOSE_NOTE_MAX = 280
export const SHARE_NOTE_MAX = 79

/** The only product-analytics events the clients may send (guides/general/quality-gates.md, NFR-12). */
export const ANALYTICS_EVENTS = [
  'signed_in',
  'onboarding_completed',
  'plan_saved',
  'session_saved',
  'day_closed',
  'close_shared',
  'week_wrapped',
  'habit_checked',
  'reminder_opened',
] as const
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number]
