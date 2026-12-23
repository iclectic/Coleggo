import { pickupSeatCheck, resolvePickupStops } from './pickupStops';

describe('pickupStops', () => {
  it('orders public stops and rejects a home-like label', () => {
    const resolved = resolvePickupStops([
      { label: 'Solihull station entrance' },
      { label: 'Library forecourt' },
    ]);
    expect(resolved).toEqual([
      expect.objectContaining({ sequence: 1, label: 'Solihull station entrance' }),
      expect.objectContaining({ sequence: 2, label: 'Library forecourt' }),
    ]);
    expect(resolvePickupStops([{ label: '12 Driveway' }])).toEqual({
      error: 'Use a public pickup stop, not a home address.',
    });
  });

  it('fails the seat check when passengers exceed seats', () => {
    expect(pickupSeatCheck({ seats: 2, activeMemberCount: 2 })).toEqual({
      ok: true,
      seatsLeft: 0,
    });
    expect(pickupSeatCheck({ seats: 2, activeMemberCount: 3 })).toEqual({
      ok: false,
      seatsLeft: 0,
    });
  });
});
