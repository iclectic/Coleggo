/** Returns true when a notification should be deferred because quiet hours are active. */
export function isInQuietHours(
  now: Date,
  quietHoursStart: number | null | undefined,
  quietHoursEnd: number | null | undefined,
): boolean {
  if (quietHoursStart == null || quietHoursEnd == null) return false;
  const minute = now.getUTCHours() * 60 + now.getUTCMinutes();
  // Equal bounds mean all-day quiet (including the final UTC minute).
  if (quietHoursStart === quietHoursEnd) return true;
  // Full-day picker range 00:00-23:59 must cover every UTC minute, including 1439.
  if (quietHoursStart === 0 && quietHoursEnd === 1439) return true;
  if (quietHoursStart < quietHoursEnd) {
    return minute >= quietHoursStart && minute < quietHoursEnd;
  }
  // Overnight quiet hours, e.g. 22:00-07:00
  return minute >= quietHoursStart || minute < quietHoursEnd;
}
