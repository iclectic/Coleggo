/** Fallback in-app route when a journey id is not available. */
export const COMPLETED_TRIP_CONTEXT_ROUTE = '/home';

/** In-app route that opens the completed or archived journey history detail. */
export function completedTripContextRoute(journeyId?: string | null): string {
  const id = journeyId?.trim();
  if (!id) return COMPLETED_TRIP_CONTEXT_ROUTE;
  return `/journeys/${id}`;
}
