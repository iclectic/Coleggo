import { JourneyState } from '@prisma/client';

export const DEFAULT_RECENT_JOURNEY_LIMIT = 10;
export const MAX_RECENT_JOURNEY_LIMIT = 25;

export type RecentJourneyRow = {
  id: string;
  scheduledFor: Date;
  state: JourneyState;
  driverMarkedCompleteAt: Date | null;
  circleId: string;
  circleName: string;
  worksiteName: string | null;
  workplaceName: string | null;
  meetingPointLabel: string | null;
};

export function normalizeRecentJourneyLimit(raw?: number | null): number {
  if (raw == null || !Number.isFinite(raw)) {
    return DEFAULT_RECENT_JOURNEY_LIMIT;
  }
  const rounded = Math.round(raw);
  if (rounded < 1) return DEFAULT_RECENT_JOURNEY_LIMIT;
  return Math.min(rounded, MAX_RECENT_JOURNEY_LIMIT);
}

export function normalizeRecentJourneyOffset(raw?: number | null): number {
  if (raw == null || !Number.isFinite(raw) || raw < 0) {
    return 0;
  }
  return Math.round(raw);
}

/** Opaque journey-id cursor for keyset paging (Prisma `cursor` / `skip: 1`). */
export function normalizeRecentJourneyCursor(
  raw?: string | null,
): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export type RecentJourneyStateFilter = 'all' | 'completed' | 'archived';

/** Restrict history to completed, archived, or both (default). */
export function normalizeRecentJourneyStateFilter(
  raw?: string | null,
): RecentJourneyStateFilter {
  if (typeof raw !== 'string') return 'all';
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === 'completed' || trimmed === 'archived') return trimmed;
  return 'all';
}

export function recentJourneyStatesForFilter(
  filter: RecentJourneyStateFilter,
): JourneyState[] {
  if (filter === 'completed') return [JourneyState.completed];
  if (filter === 'archived') return [JourneyState.archived];
  return [JourneyState.completed, JourneyState.archived];
}

/** Optional Circle id filter; null means all member Circles. */
export function normalizeRecentJourneyCircleId(
  raw?: string | null,
): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Narrow member Circle ids to an optional requested Circle the member belongs to.
 */
export function resolveRecentJourneyCircleIds(
  memberCircleIds: string[],
  requestedCircleId?: string | null,
): { circleIds: string[]; circleId: string | null } {
  const requested = normalizeRecentJourneyCircleId(requestedCircleId);
  if (!requested) {
    return { circleIds: [...memberCircleIds], circleId: null };
  }
  if (!memberCircleIds.includes(requested)) {
    return { circleIds: [], circleId: requested };
  }
  return { circleIds: [requested], circleId: requested };
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parse an optional history date bound.
 * Accepts `YYYY-MM-DD` (UTC day) or a full ISO timestamp.
 */
export function normalizeRecentJourneyDateBound(
  raw?: string | null,
  edge: 'start' | 'end' = 'start',
): Date | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const dateOnly = DATE_ONLY.exec(trimmed);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    if (
      !Number.isFinite(year)
      || !Number.isFinite(month)
      || !Number.isFinite(day)
      || month < 1
      || month > 12
      || day < 1
      || day > 31
    ) {
      return null;
    }
    if (edge === 'end') {
      return new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
    }
    return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

export function resolveRecentJourneyScheduledForRange(input: {
  from?: string | null;
  to?: string | null;
}): { from: Date | null; to: Date | null } {
  let from = normalizeRecentJourneyDateBound(input.from, 'start');
  let to = normalizeRecentJourneyDateBound(input.to, 'end');
  if (from && to && from.getTime() > to.getTime()) {
    // Caller swapped the bounds; rebuild with the earlier day as start.
    from = normalizeRecentJourneyDateBound(input.to, 'start');
    to = normalizeRecentJourneyDateBound(input.from, 'end');
  }
  return { from, to };
}

/** Prisma `scheduledFor` filter fragment for optional history date bounds. */
export function recentJourneyScheduledForWhere(input: {
  from?: Date | null;
  to?: Date | null;
}): { gte?: Date; lte?: Date } | undefined {
  const where: { gte?: Date; lte?: Date } = {};
  if (input.from) where.gte = input.from;
  if (input.to) where.lte = input.to;
  return where.gte || where.lte ? where : undefined;
}

export function nextRecentJourneyCursor<T extends { id: string }>(
  items: T[],
  hasMore: boolean,
): string | null {
  if (!hasMore || items.length === 0) return null;
  return items[items.length - 1]?.id ?? null;
}

/** Trim a DB over-fetch (`take: limit + 1`) into a page payload. */
export function trimRecentJourneyOverfetch<T>(
  rows: T[],
  limit = DEFAULT_RECENT_JOURNEY_LIMIT,
  offset = 0,
): { items: T[]; hasMore: boolean; offset: number; limit: number } {
  const pageSize = normalizeRecentJourneyLimit(limit);
  const pageOffset = normalizeRecentJourneyOffset(offset);
  const hasMore = rows.length > pageSize;
  return {
    items: hasMore ? rows.slice(0, pageSize) : rows,
    hasMore,
    offset: pageOffset,
    limit: pageSize,
  };
}

/**
 * Newest completed or archived journeys first for in-memory / mock history.
 * Production `/journeys/recent` pages with Prisma `skip`/`take` instead.
 */
export function pickRecentMemberJourneys<T extends {
  id: string;
  scheduledFor: Date;
  state: JourneyState;
  driverMarkedCompleteAt: Date | null;
}>(
  candidates: T[],
  limit = DEFAULT_RECENT_JOURNEY_LIMIT,
  offset = 0,
): { items: T[]; hasMore: boolean; offset: number; limit: number } {
  const allowed = new Set<JourneyState>([
    JourneyState.completed,
    JourneyState.archived,
  ]);
  const pageOffset = normalizeRecentJourneyOffset(offset);
  const pageSize = normalizeRecentJourneyLimit(limit);
  const ordered = [...candidates]
    .filter((journey) => allowed.has(journey.state))
    .sort((left, right) => {
      const leftAt = left.driverMarkedCompleteAt?.getTime()
        ?? left.scheduledFor.getTime();
      const rightAt = right.driverMarkedCompleteAt?.getTime()
        ?? right.scheduledFor.getTime();
      return rightAt - leftAt;
    });
  return trimRecentJourneyOverfetch(
    ordered.slice(pageOffset, pageOffset + pageSize + 1),
    pageSize,
    pageOffset,
  );
}

export function toRecentJourneySummary(input: {
  id: string;
  scheduledFor: Date;
  state: JourneyState;
  driverMarkedCompleteAt: Date | null;
  circleId: string;
  circleName?: string | null;
  worksiteName?: string | null;
  workplaceName?: string | null;
  meetingPointLabel?: string | null;
}): RecentJourneyRow {
  return {
    id: input.id,
    scheduledFor: input.scheduledFor,
    state: input.state,
    driverMarkedCompleteAt: input.driverMarkedCompleteAt,
    circleId: input.circleId,
    circleName: input.circleName?.trim() || 'Commute Circle',
    worksiteName: input.worksiteName?.trim() || null,
    workplaceName: input.workplaceName?.trim() || null,
    meetingPointLabel: input.meetingPointLabel?.trim() || null,
  };
}
