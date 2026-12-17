export const remindersKeys = {
  all: ['reminders'] as const,
  settings: () => [...remindersKeys.all, 'settings'] as const,
  due: () => [...remindersKeys.all, 'due'] as const,
  // The signed-in user: owned by auth, read here under the same key for the user's time zone.
  me: ['me'] as const,
}
