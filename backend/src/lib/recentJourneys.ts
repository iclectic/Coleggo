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
