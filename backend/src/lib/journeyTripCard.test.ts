import { buildJourneyTripCard } from './journeyTripCard';

describe('buildJourneyTripCard', () => {
  it('exposes meeting point, vehicle and planned timetable fields', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Station forecourt bay 2',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverFirstName: 'Owen',
      vehicleSummary: 'Grey hatchback',
      plannedWorksiteArrivalMinutes: 510,
    });

    expect(card.meetingPointLabel).toBe('Station forecourt bay 2');
    expect(card.vehicleSummary).toBe('Grey hatchback');
    expect(card.departureWindowStartMinutes).toBe(430);
    expect(card.departureWindowEndMinutes).toBe(445);
    expect(card.plannedWorksiteArrivalMinutes).toBe(510);
    expect(card.meetingPointAcknowledgedCount).toBe(0);
    expect(card.meetingPointAcknowledgedByMe).toBe(false);
    expect(card.timingNote).toMatch(/not live traffic ETA/i);
  });

  it('tolerates a missing meeting point and invalid window', () => {
    const card = buildJourneyTripCard({
      departureWindow: 'bad',
      meetingPointLabel: '  ',
      worksiteName: 'Dock',
      workplaceName: 'Audit Works',
    });
    expect(card.meetingPointLabel).toBeNull();
    expect(card.departureWindowStartMinutes).toBeNull();
    expect(card.vehicleSummary).toBeNull();
  });
});
