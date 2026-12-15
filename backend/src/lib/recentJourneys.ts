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

/** Newest completed or archived journeys first for the member history board. */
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
  const pageSize = normalizeRecentJourneyLimit(limit);
  const pageOffset = normalizeRecentJourneyOffset(offset);
  const ordered = [...candidates]
    .filter((journey) => allowed.has(journey.state))
    .sort((left, right) => {
      const leftAt = left.driverMarkedCompleteAt?.getTime()
        ?? left.scheduledFor.getTime();
      const rightAt = right.driverMarkedCompleteAt?.getTime()
        ?? right.scheduledFor.getTime();
      return rightAt - leftAt;
    });
  const slice = ordered.slice(pageOffset, pageOffset + pageSize + 1);
  const hasMore = slice.length > pageSize;
  return {
    items: hasMore ? slice.slice(0, pageSize) : slice,
    hasMore,
    offset: pageOffset,
    limit: pageSize,
  };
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
