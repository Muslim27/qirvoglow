import type { AppSettings } from '../types';

/** Top toggle remembers the exact previous light and dark modes separately:
    Day Light -> dark -> back returns Day Light (not Mushaf Light), and
    AMOLED -> light -> back returns AMOLED. Persisted in settings. */
export function toggleThemePatch(s: AppSettings): Partial<AppSettings> {
  if (s.theme === 'light' || s.theme === 'daylight') {
    return { lastLightTheme: s.theme, theme: s.lastDarkTheme === 'amoled' ? 'amoled' : 'dark' };
  }
  return { lastDarkTheme: s.theme, theme: s.lastLightTheme === 'light' ? 'light' : 'daylight' };
}

export function pickThemePatch(s: AppSettings, theme: AppSettings['theme']): Partial<AppSettings> {
  if (theme === 'light' || theme === 'daylight') return { theme, lastLightTheme: theme };
  return { theme, lastDarkTheme: theme };
}
