import {
  isSeatBoardJourneyClosed,
  isoWeekdayUtc,
  occupiedSeatCount,
  seatsLeft,
  utcDayBounds,
} from './seatBoard';

describe('seatBoard', () => {
  it('counts remaining circle places without going below zero', () => {
    expect(seatsLeft(3, 1)).toBe(2);
    expect(seatsLeft(2, 2)).toBe(0);
    expect(seatsLeft(2, 4)).toBe(0);
  });

  it('frees a place when a member is not travelling today', () => {
    expect(occupiedSeatCount(['driver', 'p1', 'p2'], null)).toBe(3);
    expect(
      occupiedSeatCount(
        ['driver', 'p1', 'p2'],
        [
          { profileId: 'driver', status: 'unsure' },
          { profileId: 'p1', status: 'travelling' },
          { profileId: 'p2', status: 'notTravelling' },
        ],
      ),
    ).toBe(2);
  });

  it('hides rides that have already finished or been cancelled', () => {
    expect(isSeatBoardJourneyClosed('confirmed')).toBe(false);
    expect(isSeatBoardJourneyClosed('cancelled')).toBe(true);
    expect(isSeatBoardJourneyClosed('completed')).toBe(true);
  });

  it('uses ISO weekdays and UTC day bounds', () => {
    expect(isoWeekdayUtc(new Date('2026-12-20T15:00:00.000Z'))).toBe(7);
    const bounds = utcDayBounds(new Date('2026-12-20T15:00:00.000Z'));
    expect(bounds.start.toISOString()).toBe('2026-12-20T00:00:00.000Z');
    expect(bounds.end.toISOString()).toBe('2026-12-21T00:00:00.000Z');
  });
});
