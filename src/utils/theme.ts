/** Start hour (inclusive, local time) for automatic dark mode. */
export const DARK_MODE_START_HOUR = 19;

/** End hour (exclusive, local time) for automatic dark mode. */
export const DARK_MODE_END_HOUR = 7;

/**
 * Returns true during night hours (19:00–06:59 local time) so the interface
 * switches automatically between light and dark themes without a manual toggle.
 */
export function isAutoDarkMode(date: Date = new Date()): boolean {
  const hour = date.getHours();
  return hour >= DARK_MODE_START_HOUR || hour < DARK_MODE_END_HOUR;
}
