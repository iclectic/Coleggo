/**
 * Working-day expiry for same-day manual commute signals.
 * Marks stay actionable until the start of the next UTC day.
 */

/** Absolute expiry: start of the UTC day after `at`. */
export function workingDayExpiresAt(at: Date | string): Date {
  const value = at instanceof Date ? at : new Date(at);
  return new Date(Date.UTC(
    value.getUTCFullYear(),
    value.getUTCMonth(),
    value.getUTCDate() + 1,
    0,
    0,
    0,
    0,
  ));
}

/** True when a timestamp is past the end of its UTC working day. */
export function isPastWorkingDay(
  at: Date | string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (at == null) return false;
  const value = at instanceof Date ? at : new Date(at);
  if (Number.isNaN(value.getTime())) return false;
  return now.getTime() >= workingDayExpiresAt(value).getTime();
}

/** Start of the current UTC day; signals updated before this are past their working day. */
export function workingDayExpiryCutoff(now: Date = new Date()): Date {
  return new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
    0,
    0,
    0,
    0,
  ));
}
