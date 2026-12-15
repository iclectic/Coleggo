import { COMPLETED_TRIP_CONTEXT_ROUTE, completedTripContextRoute } from './tripDeepLink';

describe('tripDeepLink', () => {
  it('builds a journey history detail route', () => {
    expect(completedTripContextRoute('journey-123')).toBe('/journeys/journey-123');
  });

  it('falls back to home when the journey id is missing', () => {
    expect(completedTripContextRoute(null)).toBe(COMPLETED_TRIP_CONTEXT_ROUTE);
    expect(completedTripContextRoute('  ')).toBe(COMPLETED_TRIP_CONTEXT_ROUTE);
  });
});
