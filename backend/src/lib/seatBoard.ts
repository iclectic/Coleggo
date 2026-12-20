/** Circle places still open. Capacity includes every member, not only passengers. */
export function seatsLeft(capacity: number, occupiedCount: number): number {
  const seats = Number.isFinite(capacity) ? Math.max(0, Math.round(capacity)) : 0;
  const taken = Number.isFinite(occupiedCount)
    ? Math.max(0, Math.round(occupiedCount))
    : 0;
  return Math.max(0, seats - taken);
}

/**
 * Places taken on a same-day ride.
 * Without a journey, every active member holds a place.
 * With a journey, a member who marked not travelling frees their place.
 */
export function occupiedSeatCount(
  memberProfileIds: string[],
  attendances: Array<{ profileId: string; status: string }> | null,
): number {
  if (attendances == null) return memberProfileIds.length;
  const statusByProfile = new Map(
    attendances.map((row) => [row.profileId, row.status]),
  );
  return memberProfileIds.filter(
    (profileId) => statusByProfile.get(profileId) !== 'notTravelling',
  ).length;
}

const CLOSED_JOURNEY_STATES = new Set([
  'completed',
  'cancelled',
  'missed',
  'archived',
]);

/** A finished or cancelled ride should not advertise seats for the rest of the day. */
export function isSeatBoardJourneyClosed(state: string | null | undefined): boolean {
  return state != null && CLOSED_JOURNEY_STATES.has(state);
}

/** ISO weekday: Monday is 1 and Sunday is 7. */
export function isoWeekdayUtc(date: Date): number {
  const day = date.getUTCDay();
  return day === 0 ? 7 : day;
}

export function utcDayBounds(now: Date): { start: Date; end: Date } {
  const start = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  ));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start, end };
}
