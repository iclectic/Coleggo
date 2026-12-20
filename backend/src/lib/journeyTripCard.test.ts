import {
  areAllBoardedArrivedAtWorksite,
  areAllEligiblePassengersThanked,
  areAllTravellingPassengersBoarded,
  buildJourneyTripCard,
  composeDriverDelayLabel,
  composePassengerDelayLabel,
  composePassengerDelaySummaryLabel,
  composeSeatFillLabel,
  composeSignalAgeLabel,
  composeSignalLastRefreshedLabel,
  composeSignalStaleHint,
  composeThanksLabel,
  composeThanksPendingLabel,
  composeTripSummaryCopy,
} from './journeyTripCard';

describe('composeThanksLabel', () => {
  it('names colleagues who thanked the driver', () => {
    expect(
      composeThanksLabel({
        members: [{ firstName: 'Alex' }, { firstName: 'Jordan' }],
        thanksCount: 2,
      }),
    ).toBe('Alex and Jordan thanked the driver');
    expect(
      composeThanksLabel({
        members: [],
        thanksCount: 1,
        thankedByMe: true,
      }),
    ).toBe('You thanked the driver');
  });
});

describe('composeSignalAgeLabel', () => {
  it('describes relative ages for manual trip signals', () => {
    const now = new Date('2026-12-15T08:10:00.000Z');
    expect(composeSignalAgeLabel('2026-12-15T08:10:00.000Z', now)).toBe('just now');
    expect(composeSignalAgeLabel('2026-12-15T08:05:00.000Z', now)).toBe(
      'about 5 minutes ago',
    );
    expect(composeSignalAgeLabel('2026-12-15T07:10:00.000Z', now)).toBe(
      'about 1 hour ago',
    );
  });

  it('appends a soft stale warning when asked and age clears the threshold', () => {
    const now = new Date('2026-12-15T08:30:00.000Z');
    expect(
      composeSignalAgeLabel('2026-12-15T08:15:00.000Z', now, { warnIfStale: true }),
    ).toBe('about 15 minutes ago');
    expect(
      composeSignalAgeLabel('2026-12-15T08:10:00.000Z', now, { warnIfStale: true }),
    ).toBe('about 20 minutes ago · may be out of date');
    expect(
      composeSignalAgeLabel('2026-12-15T07:30:00.000Z', now, { warnIfStale: true }),
    ).toBe('about 1 hour ago · may be out of date');
    expect(composeSignalAgeLabel('2026-12-15T07:30:00.000Z', now)).toBe(
      'about 1 hour ago',
    );
  });

  it('honours a shorter phase-specific stale threshold', () => {
    const now = new Date('2026-12-15T08:20:00.000Z');
    expect(
      composeSignalAgeLabel('2026-12-15T08:12:00.000Z', now, {
        warnIfStale: true,
        staleAfterMinutes: 10,
      }),
    ).toBe('about 8 minutes ago');
    expect(
      composeSignalAgeLabel('2026-12-15T08:10:00.000Z', now, {
        warnIfStale: true,
        staleAfterMinutes: 10,
      }),
    ).toBe('about 10 minutes ago · may be out of date');
  });
});

describe('composeSignalLastRefreshedLabel', () => {
  it('prefixes a pure relative age', () => {
    const now = new Date('2026-12-15T08:10:00.000Z');
    expect(composeSignalLastRefreshedLabel('2026-12-15T08:05:00.000Z', now)).toBe(
      'Last refreshed about 5 minutes ago',
    );
    expect(composeSignalStaleHint('2026-12-15T07:40:00.000Z', now, {
      warnIfStale: true,
    })).toBe('may be out of date');
    expect(composeSignalStaleHint('2026-12-15T08:05:00.000Z', now, {
      warnIfStale: true,
    })).toBeNull();
  });
});

describe('composeThanksPendingLabel', () => {
  it('names colleagues who have not thanked yet', () => {
    expect(
      composeThanksPendingLabel({
        members: [{ firstName: 'Alex' }, { firstName: 'Jordan' }],
        thanksPendingCount: 2,
      }),
    ).toBe('Alex and Jordan have not thanked the driver yet');
  });
});

describe('areAllEligiblePassengersThanked', () => {
  it('is true only when every eligible passenger has thanked after worksite arrival', () => {
    const now = '2026-12-15T12:00:00.000Z';
    expect(
      areAllEligiblePassengersThanked({
        now,
        driverProfileId: 'driver',
        driverArrivedAtWorksiteAt: null,
        memberships: [
          { profileId: 'driver' },
          { profileId: 'p1' },
        ],
        attendances: [
          { profileId: 'p1', status: 'travelling', thankedDriverAt: '2026-12-15T08:00:00.000Z' },
        ],
      }),
    ).toBe(false);
    expect(
      areAllEligiblePassengersThanked({
        now,
        driverProfileId: 'driver',
        driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
        memberships: [
          { profileId: 'driver' },
          { profileId: 'p1' },
          { profileId: 'p2' },
        ],
        attendances: [
          { profileId: 'p1', status: 'travelling', thankedDriverAt: '2026-12-15T08:00:00.000Z' },
          { profileId: 'p2', status: 'travelling', thankedDriverAt: null },
        ],
      }),
    ).toBe(false);
    expect(
      areAllEligiblePassengersThanked({
        now,
        driverProfileId: 'driver',
        driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
        memberships: [
          { profileId: 'driver' },
          { profileId: 'p1' },
          { profileId: 'p2', paused: true },
          { profileId: 'p3' },
        ],
        attendances: [
          { profileId: 'p1', status: 'travelling', thankedDriverAt: '2026-12-15T08:00:00.000Z' },
          { profileId: 'p3', status: 'notTravelling', thankedDriverAt: null },
        ],
      }),
    ).toBe(true);
  });
});

describe('areAllBoardedArrivedAtWorksite', () => {
  it('is false with no boarded travellers', () => {
    expect(areAllBoardedArrivedAtWorksite([])).toBe(false);
    expect(
      areAllBoardedArrivedAtWorksite([
        { boardedAt: null, passengerArrivedAtWorksiteAt: null, status: 'travelling' },
      ]),
    ).toBe(false);
  });

  it('is true only when every boarded traveller has marked worksite arrival', () => {
    expect(
      areAllBoardedArrivedAtWorksite([
        {
          boardedAt: '2026-12-15T07:20:00.000Z',
          passengerArrivedAtWorksiteAt: '2026-12-15T07:40:00.000Z',
          status: 'travelling',
        },
        {
          boardedAt: '2026-12-15T07:21:00.000Z',
          passengerArrivedAtWorksiteAt: null,
          status: 'travelling',
        },
      ]),
    ).toBe(false);
    expect(
      areAllBoardedArrivedAtWorksite([
        {
          boardedAt: '2026-12-15T07:20:00.000Z',
          passengerArrivedAtWorksiteAt: '2026-12-15T07:40:00.000Z',
          status: 'travelling',
        },
        {
          boardedAt: '2026-12-15T07:21:00.000Z',
          passengerArrivedAtWorksiteAt: '2026-12-15T07:41:00.000Z',
          status: 'travelling',
        },
        {
          boardedAt: null,
          passengerArrivedAtWorksiteAt: null,
          status: 'notTravelling',
        },
      ]),
    ).toBe(true);
  });
});

describe('areAllTravellingPassengersBoarded', () => {
  it('is false with no travelling passengers', () => {
    expect(
      areAllTravellingPassengersBoarded({
        driverProfileId: 'driver-1',
        attendances: [],
      }),
    ).toBe(false);
    expect(
      areAllTravellingPassengersBoarded({
        driverProfileId: 'driver-1',
        attendances: [
          { profileId: 'driver-1', status: 'travelling', boardedAt: null },
        ],
      }),
    ).toBe(false);
  });

  it('is true only when every travelling passenger has boarded', () => {
    expect(
      areAllTravellingPassengersBoarded({
        driverProfileId: 'driver-1',
        attendances: [
          {
            profileId: 'p1',
            status: 'travelling',
            boardedAt: '2026-12-15T07:20:00.000Z',
          },
          { profileId: 'p2', status: 'travelling', boardedAt: null },
          {
            profileId: 'driver-1',
            status: 'travelling',
            boardedAt: null,
          },
        ],
      }),
    ).toBe(false);
    expect(
      areAllTravellingPassengersBoarded({
        driverProfileId: 'driver-1',
        attendances: [
          {
            profileId: 'p1',
            status: 'travelling',
            boardedAt: '2026-12-15T07:20:00.000Z',
          },
          {
            profileId: 'p2',
            status: 'travelling',
            boardedAt: '2026-12-15T07:21:00.000Z',
          },
          {
            profileId: 'skip-1',
            status: 'notTravelling',
            boardedAt: null,
          },
          {
            profileId: 'driver-1',
            status: 'travelling',
            boardedAt: null,
          },
        ],
      }),
    ).toBe(true);
  });
});

describe('buildJourneyTripCard', () => {
  it('exposes meeting point, vehicle and planned timetable fields', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Station forecourt bay 2',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverFirstName: 'Owen',
      vehicleSummary: 'hatchback',
      vehicleColour: 'Grey',
      vehicleRegistration: 'ab12 cde',
      plannedWorksiteArrivalMinutes: 510,
    });

    expect(card.meetingPointLabel).toBe('Station forecourt bay 2');
    expect(card.pickupRecognitionNote).toBeNull();
    expect(card.vehicleSummary).toBe('hatchback');
    expect(card.vehicleColour).toBe('Grey');
    expect(card.vehicleRegistration).toBe('AB12 CDE');
    expect(card.vehicleDisplay).toBe('Grey hatchback · AB12 CDE');
    expect(card.departureWindowStartMinutes).toBe(430);
    expect(card.departureWindowEndMinutes).toBe(445);
    expect(card.plannedWorksiteArrivalMinutes).toBe(510);
    expect(card.plannedPickupLabel).toBe('07:10 to 07:25');
    expect(card.plannedDestinationLabel).toBe('08:30');
    expect(card.worksiteApproxLatitude).toBeNull();
    expect(card.worksiteApproxLongitude).toBeNull();
    expect(card.meetingPointAcknowledgedCount).toBe(0);
    expect(card.meetingPointAcknowledgedByMe).toBe(false);
    expect(card.waitingAtPickupCount).toBe(0);
    expect(card.waitingAtPickupByMe).toBe(false);
    expect(card.canMarkWaitingAtPickup).toBe(false);
    expect(card.walkingToPickupCount).toBe(0);
    expect(card.walkingToPickupByMe).toBe(false);
    expect(card.canMarkWalkingToPickup).toBe(false);
    expect(card.boardedCount).toBe(0);
    expect(card.boardedByMe).toBe(false);
    expect(card.canMarkBoarded).toBe(false);
    expect(card.seatCapacity).toBeNull();
    expect(card.confirmedCount).toBe(0);
    expect(card.seatFillLabel).toBeNull();
    expect(card.meetingPlaceId).toBeNull();
    expect(card.driverEnRouteToPickup).toBe(false);
    expect(card.canMarkDriverEnRoute).toBe(false);
    expect(card.driverLookingAtPickup).toBe(false);
    expect(card.canMarkDriverLooking).toBe(false);
    expect(card.driverDelayed).toBe(false);
    expect(card.driverDelayMinutes).toBeNull();
    expect(card.driverDelayLabel).toBeNull();
    expect(card.canMarkDriverDelayed).toBe(false);
    expect(card.passengerDelayedCount).toBe(0);
    expect(card.passengerDelayedByMe).toBe(false);
    expect(card.passengerDelayMinutes).toBeNull();
    expect(card.passengerDelayLabel).toBeNull();
    expect(card.passengerDelaySummaryLabel).toBeNull();
    expect(card.canMarkPassengerDelayed).toBe(false);
    expect(card.canClearPassengerDelayed).toBe(false);
    expect(card.skippedTodayCount).toBe(0);
    expect(card.skippedTodayByMe).toBe(false);
    expect(card.canSkipToday).toBe(false);
    expect(card.feedbackTargets).toEqual([]);
    expect(card.canLeaveFeedback).toBe(false);
    expect(card.feedbackTagOptions).toEqual([]);
    expect(card.progressPhase).toBe('planned');
    expect(card.progressLabel).toBe('Planned commute');
    expect(card.progressSteps).toHaveLength(8);
    expect(card.progressSteps[0]?.current).toBe(true);
    expect(card.timingNote).toMatch(/not live traffic ETA/i);
    expect(card.summaryCopy).toContain('Coleggo journey summary');
    expect(card.summaryCopy).toContain('Agreed pickup: Station forecourt bay 2');
    expect(card.summaryCopy).toContain('not live traffic ETA');
  });

  it('composes a clipboard trip summary without claiming live traffic ETA', () => {
    expect(
      composeTripSummaryCopy({
        workplaceName: 'Green Corridor',
        worksiteName: 'Riverside Gate',
        meetingPointLabel: 'Solihull station entrance',
        plannedPickupLabel: '07:10 to 07:25',
        plannedDestinationLabel: '08:30',
        vehicleDisplay: 'Grey hatchback · AB12 CDE',
        driverFirstName: 'Owen',
        seatFillLabel: '2 of 4 seats confirmed',
      }),
    ).toContain('Vehicle: Grey hatchback · AB12 CDE');
  });

  it('composes seat fill from capacity, confirmations and boarding', () => {
    expect(composeSeatFillLabel({ seatCapacity: 4, confirmedCount: 2, boardedCount: 1 }))
      .toBe('2 of 4 seats confirmed · 1 boarded');
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      seatCapacity: 4,
      confirmedCount: 3,
      boardedCount: 2,
    });
    expect(card.seatCapacity).toBe(4);
    expect(card.confirmedCount).toBe(3);
    expect(card.seatFillLabel).toBe('3 of 4 seats confirmed · 2 boarded');
  });

  it('includes worksite arrivals in seat fill without claiming live occupancy', () => {
    expect(
      composeSeatFillLabel({
        seatCapacity: 4,
        confirmedCount: 3,
        boardedCount: 2,
        passengerArrivedAtWorksiteCount: 1,
      }),
    ).toBe('3 of 4 seats confirmed · 2 boarded · 1 at worksite');
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      seatCapacity: 4,
      confirmedCount: 3,
      boardedCount: 2,
      passengerArrivedAtWorksiteCount: 2,
    });
    expect(card.seatFillLabel).toBe(
      '3 of 4 seats confirmed · 2 boarded · 2 at worksite',
    );
  });

  it('includes still-travelling counts in seat fill without claiming live occupancy', () => {
    expect(
      composeSeatFillLabel({
        seatCapacity: 4,
        confirmedCount: 3,
        boardedCount: 3,
        travellingToWorksiteCount: 2,
        passengerArrivedAtWorksiteCount: 1,
      }),
    ).toBe(
      '3 of 4 seats confirmed · 3 boarded · 2 still travelling · 1 at worksite',
    );
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      seatCapacity: 4,
      confirmedCount: 3,
      boardedCount: 3,
      travellingToWorksiteCount: 2,
      passengerArrivedAtWorksiteCount: 1,
    });
    expect(card.seatFillLabel).toBe(
      '3 of 4 seats confirmed · 3 boarded · 2 still travelling · 1 at worksite',
    );
  });

  it('exposes a public pickup recognition tip on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      pickupRecognitionNote: 'Grey hatchback near the ticket hall',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
    });
    expect(card.pickupRecognitionNote).toBe('Grey hatchback near the ticket hall');
    expect(card.summaryCopy).toContain('Pickup tip: Grey hatchback near the ticket hall');
  });

  it('exposes driver looking-for-passenger without claiming live GPS', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverLookingAtPickupAt: '2026-12-15T07:12:00.000Z',
      driverArrivedAtPickupAt: '2026-12-15T07:10:00.000Z',
      canMarkDriverLooking: true,
      canClearDriverLooking: true,
      now: '2026-12-15T07:16:00.000Z',
    });
    expect(card.driverLookingAtPickup).toBe(true);
    expect(card.canMarkDriverLooking).toBe(false);
    expect(card.canClearDriverLooking).toBe(true);
    expect(card.driverLookingAgeLabel).toBe('about 4 minutes ago');
    expect(card.progressLabel).toMatch(/driver at pickup · about 4 minutes ago/i);
    expect(card.timingNote).toMatch(/looking for a colleague/i);
    expect(card.timingNote).toMatch(/not live GPS/i);

    const withLastCall = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverLookingAtPickupAt: '2026-12-15T07:12:00.000Z',
      driverLastCallAt: '2026-12-15T07:14:00.000Z',
      canClearDriverLooking: true,
    });
    expect(withLastCall.canClearDriverLooking).toBe(false);
  });

  it('exposes cannot-make-this-pickup skip without claiming live GPS', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      skippedTodayCount: 1,
      skippedTodayByMe: true,
      skippedTodayAt: '2026-12-15T07:00:00.000Z',
      canSkipToday: true,
      now: '2026-12-15T07:09:00.000Z',
    });
    expect(card.skippedTodayCount).toBe(1);
    expect(card.skippedTodayByMe).toBe(true);
    expect(card.skippedTodayAgeLabel).toBe('about 9 minutes ago');
    expect(card.canSkipToday).toBe(false);
  });

  it('exposes driver ready for boarding without claiming live GPS', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverReadyToBoardAt: '2026-12-15T07:11:00.000Z',
      driverArrivedAtPickupAt: '2026-12-15T07:10:00.000Z',
      canMarkDriverReadyToBoard: true,
      canClearDriverReadyToBoard: true,
      now: '2026-12-15T07:14:00.000Z',
    });
    expect(card.driverReadyToBoard).toBe(true);
    expect(card.canMarkDriverReadyToBoard).toBe(false);
    expect(card.canClearDriverReadyToBoard).toBe(true);
    expect(card.driverReadyToBoardAgeLabel).toBe('about 3 minutes ago');
    expect(card.progressLabel).toMatch(/driver at pickup · about 3 minutes ago/i);
    expect(card.timingNote).toMatch(/ready for boarding/i);
    expect(card.timingNote).toMatch(/not live GPS/i);

    const cleared = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtPickupAt: '2026-12-15T07:10:00.000Z',
      canMarkDriverReadyToBoard: true,
      canClearDriverReadyToBoard: true,
    });
    expect(cleared.driverReadyToBoard).toBe(false);
    expect(cleared.canMarkDriverReadyToBoard).toBe(true);
    expect(cleared.canClearDriverReadyToBoard).toBe(false);
  });

  it('exposes driver last call at pickup without claiming live GPS', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtPickupAt: '2026-12-15T07:10:00.000Z',
      driverLastCallAt: '2026-12-15T07:12:00.000Z',
      canMarkDriverLastCall: true,
      canClearDriverLastCall: true,
      now: '2026-12-15T07:18:00.000Z',
    });
    expect(card.driverLastCall).toBe(true);
    expect(card.canMarkDriverLastCall).toBe(false);
    expect(card.canClearDriverLastCall).toBe(true);
    expect(card.driverLastCallAgeLabel).toBe('about 6 minutes ago');
    expect(card.progressLabel).toMatch(/driver at pickup · about 6 minutes ago/i);
    expect(card.timingNote).toMatch(/last call/i);
    expect(card.timingNote).toMatch(/not live GPS/i);

    const cleared = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverLookingAtPickupAt: '2026-12-15T07:10:00.000Z',
      canMarkDriverLastCall: true,
      canClearDriverLastCall: true,
    });
    expect(cleared.driverLastCall).toBe(false);
    expect(cleared.canMarkDriverLastCall).toBe(true);
    expect(cleared.canClearDriverLastCall).toBe(false);
  });

  it('names colleagues who acknowledged the pickup on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      meetingPointAcknowledgedCount: 2,
      meetingPointAcknowledgedByMe: true,
      meetingPointAcknowledgedAt: '2026-12-15T07:05:00.000Z',
      canClearMeetingPointAcknowledged: true,
      meetingPointAcknowledgedMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
      now: '2026-12-15T07:11:00.000Z',
    });
    expect(card.meetingPointAcknowledgedCount).toBe(2);
    expect(card.meetingPointAcknowledgedByMe).toBe(true);
    expect(card.meetingPointAcknowledgedAgeLabel).toBe('about 6 minutes ago');
    expect(card.canClearMeetingPointAcknowledged).toBe(true);
    expect(card.meetingPointAcknowledgedMembers.map((m) => m.firstName)).toEqual([
      'Alex',
      'Jordan',
    ]);
    expect(card.meetingPointAcknowledgedLabel).toBe(
      'Alex and Jordan acknowledged this pickup',
    );
    expect(card.summaryCopy).toMatch(
      /Acknowledged: Alex and Jordan acknowledged this pickup/,
    );
  });

  it('hides clear pickup acknowledgement after later passenger signals', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      meetingPointAcknowledgedByMe: true,
      waitingAtPickupByMe: true,
      canClearMeetingPointAcknowledged: true,
    });
    expect(card.canClearMeetingPointAcknowledged).toBe(false);
  });

  it('names colleagues still expected at pickup on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      expectedAtPickupCount: 2,
      expectedAtPickupByMe: true,
      expectedAtPickupMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.expectedAtPickupCount).toBe(2);
    expect(card.expectedAtPickupByMe).toBe(true);
    expect(card.expectedAtPickupMembers.map((m) => m.firstName)).toEqual([
      'Alex',
      'Jordan',
    ]);
    expect(card.expectedAtPickupLabel).toBe('Alex and Jordan are still expected');
    expect(card.summaryCopy).toMatch(/Still expected: Alex and Jordan are still expected/);
  });

  it('names colleagues still travelling to worksite on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      travellingToWorksiteCount: 2,
      travellingToWorksiteByMe: true,
      travellingToWorksiteMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.travellingToWorksiteCount).toBe(2);
    expect(card.travellingToWorksiteByMe).toBe(true);
    expect(card.travellingToWorksiteMembers.map((m) => m.firstName)).toEqual([
      'Alex',
      'Jordan',
    ]);
    expect(card.travellingToWorksiteLabel).toBe(
      'Alex and Jordan are still travelling to worksite',
    );
    expect(card.summaryCopy).toMatch(
      /Still travelling: Alex and Jordan are still travelling to worksite/,
    );
  });

  it('names colleagues confirmed travelling on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      confirmedCount: 2,
      confirmedByMe: true,
      confirmedMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.confirmedCount).toBe(2);
    expect(card.confirmedByMe).toBe(true);
    expect(card.confirmedMembers.map((m) => m.firstName)).toEqual([
      'Alex',
      'Jordan',
    ]);
    expect(card.confirmedLabel).toBe(
      'Alex and Jordan are confirmed for this journey',
    );
    expect(card.summaryCopy).toMatch(
      /Confirmed: Alex and Jordan are confirmed for this journey/,
    );
  });

  it('names colleagues still awaiting confirmation on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      awaitingConfirmationCount: 2,
      awaitingConfirmationByMe: true,
      awaitingConfirmationMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.awaitingConfirmationCount).toBe(2);
    expect(card.awaitingConfirmationByMe).toBe(true);
    expect(card.awaitingConfirmationMembers.map((m) => m.firstName)).toEqual([
      'Alex',
      'Jordan',
    ]);
    expect(card.awaitingConfirmationLabel).toBe(
      'Alex and Jordan have not confirmed yet',
    );
    expect(card.summaryCopy).toMatch(
      /Awaiting confirmation: Alex and Jordan have not confirmed yet/,
    );
  });

  it('names colleagues on the way to pickup on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      walkingToPickupCount: 2,
      walkingToPickupMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.walkingToPickupMembers).toEqual([
      { profileId: 'p1', firstName: 'Alex' },
      { profileId: 'p2', firstName: 'Jordan' },
    ]);
    expect(card.walkingToPickupLabel).toBe(
      'Alex and Jordan are on the way to pickup',
    );
    expect(card.summaryCopy).toContain(
      'On the way: Alex and Jordan are on the way to pickup',
    );
  });

  it('names colleagues who arrived at worksite on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      passengerArrivedAtWorksiteCount: 2,
      passengerArrivedAtWorksiteByMe: true,
      passengerArrivedAtWorksiteAt: '2026-12-15T07:40:00.000Z',
      canMarkPassengerArrivedAtWorksite: true,
      passengerArrivedAtWorksiteMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
      now: '2026-12-15T07:46:00.000Z',
    });
    expect(card.passengerArrivedAtWorksiteCount).toBe(2);
    expect(card.passengerArrivedAtWorksiteByMe).toBe(true);
    expect(card.passengerArrivedAtWorksiteAgeLabel).toBe('about 6 minutes ago');
    expect(card.canMarkPassengerArrivedAtWorksite).toBe(false);
    expect(card.canClearPassengerArrivedAtWorksite).toBe(false);
    expect(card.passengerArrivedAtWorksiteLabel).toBe(
      'Alex and Jordan have arrived at worksite',
    );
    expect(card.summaryCopy).toMatch(
      /At worksite: Alex and Jordan have arrived at worksite/,
    );
    expect(card.progressPhase).toBe('passengers_at_worksite');
    expect(card.progressLabel).toMatch(
      /colleagues arrived at worksite · about 6 minutes ago/i,
    );
    expect(card.timingNote).toMatch(/colleagues have marked arrival at worksite/i);
  });

  it('keeps driver arrived-at-worksite ahead of passenger worksite progress', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      passengerArrivedAtWorksiteCount: 2,
      passengerArrivedAtWorksiteByMe: true,
    });
    expect(card.progressPhase).toBe('arrived_at_worksite');
    expect(card.progressSteps.find((step) => step.id === 'passengers_at_worksite')?.done)
      .toBe(true);
    expect(card.allBoardedArrivedAtWorksite).toBe(false);
  });

  it('flags when all boarded colleagues have marked worksite arrival', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      boardedCount: 2,
      passengerArrivedAtWorksiteCount: 2,
      travellingToWorksiteCount: 0,
      canMarkArrivedAtWorksite: true,
    });
    expect(card.allBoardedArrivedAtWorksite).toBe(true);
    expect(card.allBoardedArrivedAtWorksiteLabel).toBe(
      'All boarded colleagues have marked arrival at worksite',
    );
    expect(card.suggestMarkArrivedAtWorksite).toBe(true);
    expect(card.suggestMarkArrivedAtWorksiteLabel).toMatch(
      /confirm arrived at worksite/i,
    );
    expect(card.timingNote).toMatch(
      /all boarded colleagues have marked arrival at worksite/i,
    );
    expect(card.summaryCopy).toMatch(
      /Worksite check: All boarded colleagues have marked arrival at worksite/,
    );
  });

  it('suggests waiting at pickup after the driver arrives', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtPickupAt: '2026-12-15T07:15:00.000Z',
      canMarkWaitingAtPickup: true,
    });
    expect(card.suggestMarkWaitingAtPickup).toBe(true);
    expect(card.suggestMarkWaitingAtPickupLabel).toMatch(/waiting when ready/i);
    expect(card.timingNote).toMatch(/mark that you are waiting/i);
    expect(card.summaryCopy).toMatch(
      /Wait at pickup: Driver has arrived at the agreed pickup/,
    );
  });

  it('does not suggest waiting once the driver has given last call', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtPickupAt: '2026-12-15T07:15:00.000Z',
      driverLastCallAt: '2026-12-15T07:18:00.000Z',
      canMarkWaitingAtPickup: true,
      canMarkBoarded: true,
    });
    expect(card.suggestMarkWaitingAtPickup).toBe(false);
    expect(card.suggestMarkBoarded).toBe(true);
  });

  it('suggests mark boarded after driver last call', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverLastCallAt: '2026-12-15T07:18:00.000Z',
      canMarkBoarded: true,
    });
    expect(card.suggestMarkBoarded).toBe(true);
    expect(card.suggestMarkBoardedLabel).toMatch(/last call/i);
    expect(card.timingNote).toMatch(/mark that you have boarded/i);
    expect(card.summaryCopy).toMatch(/Board now: Driver has given last call/);
  });

  it('suggests mark boarded after driver ready for boarding', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverReadyToBoardAt: '2026-12-15T07:17:00.000Z',
      canMarkBoarded: true,
    });
    expect(card.suggestMarkBoarded).toBe(true);
    expect(card.suggestMarkBoardedLabel).toMatch(/ready for boarding/i);
    expect(card.canMarkBoarded).toBe(true);
  });

  it('does not suggest boarded when the passenger already boarded', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverLastCallAt: '2026-12-15T07:18:00.000Z',
      canMarkBoarded: true,
      boardedByMe: true,
      boardedCount: 1,
    });
    expect(card.suggestMarkBoarded).toBe(false);
    expect(card.canMarkBoarded).toBe(false);
  });

  it('suggests mark underway when all travelling passengers have boarded', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      boardedCount: 2,
      allTravellingBoarded: true,
      canMarkJourneyUnderway: true,
    });
    expect(card.allTravellingBoarded).toBe(true);
    expect(card.allTravellingBoardedLabel).toBe(
      'All travelling colleagues have boarded',
    );
    expect(card.suggestMarkJourneyUnderway).toBe(true);
    expect(card.suggestMarkJourneyUnderwayLabel).toMatch(
      /mark commute underway/i,
    );
    expect(card.timingNote).toMatch(
      /all travelling colleagues have boarded/i,
    );
    expect(card.summaryCopy).toMatch(
      /Boarded check: All travelling colleagues have boarded/,
    );
    expect(card.summaryCopy).toMatch(
      /Underway: All travelling colleagues have boarded/,
    );
  });

  it('does not suggest underway after the driver has already marked it', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      boardedCount: 2,
      allTravellingBoarded: true,
      canMarkJourneyUnderway: true,
      driverUnderwayToWorksiteAt: '2026-12-15T07:30:00.000Z',
    });
    expect(card.allTravellingBoarded).toBe(false);
    expect(card.suggestMarkJourneyUnderway).toBe(false);
    expect(card.canMarkJourneyUnderway).toBe(false);
  });

  it('suggests leave feedback after worksite arrival when peers remain', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      canLeaveFeedback: true,
      feedbackTargets: [
        { profileId: 'p1', firstName: 'Alex', alreadySubmitted: false },
        { profileId: 'p2', firstName: 'Jordan', alreadySubmitted: true },
      ],
    });
    expect(card.canLeaveFeedback).toBe(true);
    expect(card.suggestLeaveFeedback).toBe(true);
    expect(card.suggestLeaveFeedbackLabel).toMatch(/commute feedback/i);
    expect(card.feedbackPendingCount).toBe(1);
    expect(card.feedbackPendingMembers).toEqual([
      { profileId: 'p1', firstName: 'Alex' },
    ]);
    expect(card.feedbackPendingLabel).toBe('Alex still needs your feedback');
    expect(card.timingNote).toMatch(/share brief commute feedback/i);
    expect(card.summaryCopy).toMatch(
      /Pending feedback: Alex still needs your feedback/,
    );
    expect(card.summaryCopy).toMatch(
      /Feedback: Share brief commute feedback for colleagues when ready/,
    );
  });

  it('surfaces working-day expiry note for delay marks', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDelayedAt: '2026-12-15T07:05:00.000Z',
      driverDelayMinutes: 10,
      canClearDriverDelayed: true,
    });
    expect(card.delayWorkingDayNote).toMatch(/working day/i);
  });

  it('surfaces working-day expiry note for skip-today marks', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      skippedTodayCount: 1,
      skippedTodayByMe: true,
      canClearSkipToday: true,
    });
    expect(card.skipWorkingDayNote).toMatch(/working day/i);
  });

  it('surfaces workplace window expiry note for completed journeys', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      journeyCompleted: true,
      driverMarkedCompleteAt: '2026-12-15T08:05:00.000Z',
      journeyCompleteExpiresAt: '2026-12-15T12:05:00.000Z',
      journeyCompleteWorkingDayNote: 'Completed journeys archive after 4 hours.',
      canClearJourneyComplete: true,
    });
    expect(card.journeyCompleteExpiresAt).toBe('2026-12-15T12:05:00.000Z');
    expect(card.journeyCompleteWorkingDayNote).toMatch(/4 hours/i);
  });

  it('surfaces working-day expiry note for thank-you marks', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      thankedByMe: true,
      thankedDriverAt: '2026-12-15T08:05:00.000Z',
      canClearThanks: true,
      thanksCount: 1,
    });
    expect(card.thanksExpiresAt).toBe('2026-12-16T00:00:00.000Z');
    expect(card.thanksWorkingDayNote).toMatch(/working day/i);
  });

  it('surfaces working-day expiry note for submitted peer feedback', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      feedbackSubmittedAt: '2026-12-15T08:00:00.000Z',
      feedbackExpiresAt: '2026-12-16T00:00:00.000Z',
      feedbackWorkingDayNote:
        'Peer feedback tags clear after the working day (UTC).',
      canClearFeedback: true,
      feedbackTargets: [
        {
          profileId: 'p2',
          firstName: 'Jordan',
          alreadySubmitted: true,
          submittedAt: '2026-12-15T08:00:00.000Z',
          tags: ['ready_on_time'],
          tagLabels: ['Ready on time'],
        },
      ],
    });
    expect(card.feedbackExpiresAt).toBe('2026-12-16T00:00:00.000Z');
    expect(card.feedbackWorkingDayNote).toMatch(/working day/i);
  });

  it('names multiple colleagues still needing feedback', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      canLeaveFeedback: true,
      feedbackTargets: [
        { profileId: 'p1', firstName: 'Alex', alreadySubmitted: false },
        { profileId: 'p2', firstName: 'Jordan', alreadySubmitted: false },
      ],
    });
    expect(card.feedbackPendingCount).toBe(2);
    expect(card.feedbackPendingLabel).toBe(
      'Alex and Jordan still need your feedback',
    );
  });

  it('does not suggest leave feedback when every peer already has feedback', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      canLeaveFeedback: true,
      feedbackSubmittedAt: '2026-12-15T07:48:00.000Z',
      feedbackTargets: [
        {
          profileId: 'p1',
          firstName: 'Alex',
          alreadySubmitted: true,
          submittedAt: '2026-12-15T07:48:00.000Z',
        },
      ],
      now: '2026-12-15T07:53:00.000Z',
    });
    expect(card.canLeaveFeedback).toBe(false);
    expect(card.suggestLeaveFeedback).toBe(false);
    expect(card.suggestLeaveFeedbackLabel).toBeNull();
    expect(card.feedbackPendingCount).toBe(0);
    expect(card.feedbackPendingLabel).toBeNull();
    expect(card.feedbackSubmittedAgeLabel).toBe('about 5 minutes ago');
    expect(card.feedbackTargets[0]?.submittedAgeLabel).toBe('about 5 minutes ago');
  });

  it('suggests mark journey complete after worksite arrival', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      canMarkJourneyComplete: true,
    });
    expect(card.journeyCompleted).toBe(false);
    expect(card.canMarkJourneyComplete).toBe(true);
    expect(card.suggestMarkJourneyComplete).toBe(true);
    expect(card.suggestMarkJourneyCompleteLabel).toMatch(
      /peer feedback is up to date/i,
    );
    expect(card.summaryCopy).toMatch(
      /Complete: Peer feedback is up to date. Mark this commute complete when ready/,
    );
  });

  it('notes pending feedback when suggesting journey complete', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      canMarkJourneyComplete: true,
      canLeaveFeedback: true,
      feedbackTargets: [
        { profileId: 'p1', firstName: 'Alex', alreadySubmitted: false },
      ],
    });
    expect(card.suggestMarkJourneyComplete).toBe(true);
    expect(card.suggestMarkJourneyCompleteLabel).toMatch(
      /still have pending peer feedback/i,
    );
  });

  it('notes all-thanked state when suggesting journey complete', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      canMarkJourneyComplete: true,
      allEligibleThanked: true,
    });
    expect(card.suggestMarkJourneyComplete).toBe(true);
    expect(card.suggestMarkJourneyCompleteLabel).toMatch(
      /every eligible colleague has thanked you/i,
    );
    expect(card.summaryCopy).toMatch(
      /Complete: Every eligible colleague has thanked you/,
    );
  });

  it('marks journey complete without claiming live GPS confirmation', () => {
    const card = buildJourneyTripCard({
      journeyId: 'journey-complete-1',
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      journeyCompleted: true,
      driverMarkedCompleteAt: '2026-12-15T08:05:00.000Z',
      canMarkJourneyComplete: true,
      canClearJourneyComplete: true,
      canClearArrivedAtWorksite: true,
      canLeaveFeedback: true,
      feedbackTargets: [
        { profileId: 'p1', firstName: 'Alex', alreadySubmitted: false },
      ],
      now: '2026-12-15T08:05:00.000Z',
    });
    expect(card.journeyCompleted).toBe(true);
    expect(card.journeyCompletedAt).toBe('2026-12-15T08:05:00.000Z');
    expect(card.progressPhase).toBe('completed');
    expect(card.journeyCompletedAgeLabel).toBe('just now');
    expect(card.progressLabel).toBe('Commute complete · just now');
    expect(card.canMarkJourneyComplete).toBe(false);
    expect(card.suggestMarkJourneyComplete).toBe(false);
    expect(card.canClearJourneyComplete).toBe(true);
    expect(card.canClearArrivedAtWorksite).toBe(false);
    expect(card.canLeaveFeedback).toBe(false);
    expect(card.suggestCopyTripSummary).toBe(true);
    expect(card.suggestCopyTripSummaryLabel).toMatch(/share this completed trip summary/i);
    expect(card.summaryCopy).toMatch(/Status: Commute marked complete/);
    expect(card.summaryCopy).toContain('Open in Coleggo: /journeys/journey-complete-1');
    expect(card.timingNote).toMatch(/marked complete/i);
  });

  it('names colleagues who have not thanked the driver yet', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      thanksPendingMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.thanksPendingCount).toBe(2);
    expect(card.thanksPendingLabel).toBe(
      'Alex and Jordan have not thanked the driver yet',
    );
    expect(card.summaryCopy).toMatch(/Pending thanks:/);
  });

  it('shows all-eligible-thanked banner after worksite arrival', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      allEligibleThanked: true,
      thanksCount: 2,
      thanksMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.allEligibleThanked).toBe(true);
    expect(card.allEligibleThankedLabel).toMatch(/every eligible colleague has thanked/i);
    expect(card.summaryCopy).toMatch(/Thanks check:/);
    expect(card.timingNote).toMatch(/every eligible colleague has thanked/i);
  });

  it('nudges thank-you after commute complete when the viewer can still thank', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      journeyCompleted: true,
      driverMarkedCompleteAt: '2026-12-15T08:05:00.000Z',
      canThankDriver: true,
      thankedByMe: false,
    });
    expect(card.suggestThankDriver).toBe(true);
    expect(card.suggestThankDriverLabel).toMatch(/marked complete/i);
    expect(card.timingNote).toMatch(/thank the driver/i);
    expect(card.summaryCopy).toMatch(/Thank-you:/);
  });

  it('exposes passenger thank-you after worksite arrival', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      thanksCount: 1,
      thankedByMe: false,
      canThankDriver: true,
      thanksMembers: [{ profileId: 'p2', firstName: 'Alex' }],
    });
    expect(card.canThankDriver).toBe(true);
    expect(card.suggestThankDriver).toBe(true);
    expect(card.suggestThankDriverLabel).toMatch(/thank the driver/i);
    expect(card.thanksCount).toBe(1);
    expect(card.thanksLabel).toBe('Alex thanked the driver');
    expect(card.summaryCopy).toMatch(/Thanks: Alex thanked the driver/);
    expect(card.summaryCopy).toMatch(/Thank-you:/);
    expect(card.timingNote).toMatch(/thank the driver/i);

    const afterThanks = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      thanksCount: 1,
      thankedByMe: true,
      thankedDriverAt: '2026-12-15T07:45:00.000Z',
      costShareAgreement:
        'Optional fuel and running-cost share between colleagues.',
      costShareAmountPence: 250,
      canThankDriver: true,
      thanksMembers: [{ profileId: 'p2', firstName: 'Alex' }],
      now: '2026-12-15T07:50:00.000Z',
    });
    expect(afterThanks.canThankDriver).toBe(false);
    expect(afterThanks.suggestThankDriver).toBe(false);
    expect(afterThanks.thankedByMe).toBe(true);
    expect(afterThanks.thankedDriverAgeLabel).toBe('about 5 minutes ago');
    expect(afterThanks.canClearThanks).toBe(false);
    expect(afterThanks.suggestCostShareAfterThanks).toBe(true);
    expect(afterThanks.suggestCostShareAfterThanksLabel).toMatch(/£2\.50/);
    expect(afterThanks.costShareAmountPence).toBe(250);
    expect(afterThanks.summaryCopy).toMatch(/Cost-share:/);

    const clearable = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      thanksCount: 1,
      thankedByMe: true,
      canClearThanks: true,
      thanksMembers: [{ profileId: 'p2', firstName: 'Alex' }],
    });
    expect(clearable.canClearThanks).toBe(true);
  });

  it('allows clear passenger arrived-at-worksite when already marked', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      passengerArrivedAtWorksiteByMe: true,
      canClearPassengerArrivedAtWorksite: true,
    });
    expect(card.canClearPassengerArrivedAtWorksite).toBe(true);
  });

  it('names colleagues who have boarded on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      boardedCount: 2,
      boardedMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.boardedMembers).toEqual([
      { profileId: 'p1', firstName: 'Alex' },
      { profileId: 'p2', firstName: 'Jordan' },
    ]);
    expect(card.boardedLabel).toBe('Alex and Jordan have boarded');
    expect(card.summaryCopy).toContain('Boarded: Alex and Jordan have boarded');
  });

  it('names colleagues waiting at pickup on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      waitingAtPickupCount: 2,
      waitingAtPickupMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.waitingAtPickupMembers).toEqual([
      { profileId: 'p1', firstName: 'Alex' },
      { profileId: 'p2', firstName: 'Jordan' },
    ]);
    expect(card.waitingAtPickupLabel).toBe('Alex and Jordan are waiting at pickup');
    expect(card.summaryCopy).toContain('Waiting: Alex and Jordan are waiting at pickup');
  });

  it('exposes clear-skip when the member already skipped today', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      skippedTodayCount: 1,
      skippedTodayByMe: true,
      canSkipToday: true,
      canClearSkipToday: true,
    });
    expect(card.skippedTodayByMe).toBe(true);
    expect(card.canSkipToday).toBe(false);
    expect(card.canClearSkipToday).toBe(true);
  });

  it('names colleagues who cannot make this pickup on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      skippedTodayCount: 2,
      skippedTodayMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
    });
    expect(card.skippedTodayMembers).toEqual([
      { profileId: 'p1', firstName: 'Alex' },
      { profileId: 'p2', firstName: 'Jordan' },
    ]);
    expect(card.skippedTodayLabel).toBe('Alex and Jordan cannot make this pickup');
    expect(card.summaryCopy).toContain('Skipped: Alex and Jordan cannot make this pickup');
  });

  it('exposes a passenger late-to-pickup estimate without claiming live traffic ETA', () => {
    expect(composePassengerDelayLabel(10)).toBe('Running about 10 minutes late to pickup');
    expect(composePassengerDelaySummaryLabel({
      delayedCount: 2,
      delayedByMe: true,
      myDelayMinutes: 10,
    })).toBe('You and 1 colleague(s) are running late to pickup');
    expect(composePassengerDelaySummaryLabel({
      delayedCount: 2,
      delayedByMe: false,
      members: [
        { firstName: 'Alex', delayMinutes: 10 },
        { firstName: 'Jordan', delayMinutes: 5 },
      ],
    })).toBe('Alex (~10 min) and Jordan (~5 min) are running late to pickup');
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      passengerDelayedCount: 2,
      passengerDelayedByMe: true,
      passengerDelayedAt: '2026-12-15T07:02:00.000Z',
      passengerDelayMinutes: 10,
      passengerDelayedMembers: [
        { profileId: 'p1', firstName: 'Alex', delayMinutes: 10 },
        { profileId: 'p2', firstName: 'Jordan', delayMinutes: 5 },
      ],
      canMarkPassengerDelayed: true,
      canClearPassengerDelayed: true,
      now: '2026-12-15T07:10:00.000Z',
    });
    expect(card.passengerDelayedCount).toBe(2);
    expect(card.passengerDelayedByMe).toBe(true);
    expect(card.passengerDelayedAgeLabel).toBe('about 8 minutes ago');
    expect(card.passengerDelayMinutes).toBe(10);
    expect(card.passengerDelayLabel).toBe('Running about 10 minutes late to pickup');
    expect(card.passengerDelaySummaryLabel).toBe(
      'Alex (~10 min) and Jordan (~5 min) are running late to pickup',
    );
    expect(card.passengerDelayedMembers.map((m) => m.firstName)).toEqual([
      'Alex',
      'Jordan',
    ]);
    expect(card.canMarkPassengerDelayed).toBe(false);
    expect(card.canClearPassengerDelayed).toBe(true);
    expect(card.summaryCopy).toMatch(/Late to pickup: Alex/);
    expect(card.timingNote).toMatch(/Alex \(\~10 min\) and Jordan \(\~5 min\) are running late to pickup/i);
    expect(card.timingNote).toMatch(/not live traffic ETA/i);
  });

  it('exposes a manual running-late estimate without claiming live traffic ETA', () => {
    expect(composeDriverDelayLabel(10)).toBe('Running about 10 minutes late');
    expect(composeDriverDelayLabel(10, { leg: 'worksite' })).toBe(
      'About 10 minutes late to worksite',
    );
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDelayedAt: '2026-12-15T07:05:00.000Z',
      driverDelayMinutes: 10,
      canMarkDriverDelayed: true,
      driverDepartedForPickupAt: '2026-12-15T07:00:00.000Z',
      now: '2026-12-15T07:12:00.000Z',
    });
    expect(card.driverDelayed).toBe(true);
    expect(card.driverDelayMinutes).toBe(10);
    expect(card.driverDelayLeg).toBe('pickup');
    expect(card.driverDelayLabel).toBe('Running about 10 minutes late');
    expect(card.driverDelayedAgeLabel).toBe('about 7 minutes ago');
    expect(card.canMarkDriverDelayed).toBe(true);
    expect(card.canClearDriverDelayed).toBe(false);
    expect(card.driverEnRouteToPickup).toBe(true);
    expect(card.timingNote).toMatch(/running about 10 minutes late/i);
    expect(card.timingNote).toMatch(/not live traffic ETA/i);

    const clearable = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDelayedAt: '2026-12-15T07:05:00.000Z',
      driverDelayMinutes: 10,
      canClearDriverDelayed: true,
    });
    expect(clearable.canClearDriverDelayed).toBe(true);
  });

  it('labels driver delay as late to worksite once the commute is underway', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverUnderwayToWorksiteAt: '2026-12-15T07:18:00.000Z',
      driverDelayedAt: '2026-12-15T07:20:00.000Z',
      driverDelayMinutes: 15,
      canMarkDriverDelayed: true,
      now: '2026-12-15T07:24:00.000Z',
    });
    expect(card.driverDelayLeg).toBe('worksite');
    expect(card.driverDelayLabel).toBe('About 15 minutes late to worksite');
    expect(card.driverDelayedAgeLabel).toBe('about 4 minutes ago');
    expect(card.timingNote).toMatch(/about 15 minutes late to worksite/i);
    expect(card.timingNote).toMatch(/not live traffic ETA/i);
  });

  it('names colleagues who can see the vehicle on the trip card', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      spottedVehicleCount: 2,
      spottedVehicleByMe: true,
      spottedVehicleAt: '2026-12-15T07:11:00.000Z',
      canMarkSpottedVehicle: true,
      canClearSpottedVehicle: true,
      spottedVehicleMembers: [
        { profileId: 'p1', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Jordan' },
      ],
      now: '2026-12-15T07:14:00.000Z',
    });
    expect(card.spottedVehicleCount).toBe(2);
    expect(card.spottedVehicleByMe).toBe(true);
    expect(card.canMarkSpottedVehicle).toBe(false);
    expect(card.canClearSpottedVehicle).toBe(true);
    expect(card.spottedVehicleAgeLabel).toBe('about 3 minutes ago');
    expect(card.spottedVehicleLabel).toBe('Alex and Jordan can see the vehicle');
    expect(card.summaryCopy).toMatch(/Spotted vehicle: Alex and Jordan can see the vehicle/);
  });

  it('exposes waiting-at-pickup readiness without claiming live GPS', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      waitingAtPickupCount: 2,
      waitingAtPickupByMe: true,
      waitingAtPickupAt: '2026-12-15T07:08:00.000Z',
      canMarkWaitingAtPickup: true,
      canClearWaitingAtPickup: true,
      boardedCount: 1,
      boardedByMe: true,
      boardedAt: '2026-12-15T07:12:00.000Z',
      canMarkBoarded: true,
      now: '2026-12-15T07:15:00.000Z',
    });
    expect(card.waitingAtPickupCount).toBe(2);
    expect(card.waitingAtPickupByMe).toBe(true);
    expect(card.waitingAtPickupAgeLabel).toBe('about 7 minutes ago');
    expect(card.canMarkWaitingAtPickup).toBe(false);
    expect(card.canClearWaitingAtPickup).toBe(false);
    expect(card.canMarkWalkingToPickup).toBe(false);
    expect(card.boardedCount).toBe(1);
    expect(card.boardedByMe).toBe(true);
    expect(card.boardedAgeLabel).toBe('about 3 minutes ago');
    expect(card.canMarkBoarded).toBe(false);
    expect(card.canClearBoarded).toBe(false);
    expect(card.progressPhase).toBe('passengers_boarded');
    expect(card.progressLabel).toBe('Colleagues boarded');
    expect(card.timingNote).toMatch(/have boarded/i);
  });

  it('allows clear boarded before worksite arrival', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      boardedByMe: true,
      canClearBoarded: true,
    });
    expect(card.canClearBoarded).toBe(true);
  });

  it('allows clear waiting-at-pickup before boarding', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      waitingAtPickupByMe: true,
      canClearWaitingAtPickup: true,
    });
    expect(card.canClearWaitingAtPickup).toBe(true);
  });

  it('exposes on-the-way-to-pickup readiness without claiming live GPS', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      walkingToPickupCount: 2,
      walkingToPickupByMe: true,
      walkingToPickupAt: '2026-12-15T07:05:00.000Z',
      canMarkWalkingToPickup: true,
      canClearWalkingToPickup: true,
      now: '2026-12-15T07:10:00.000Z',
    });
    expect(card.walkingToPickupCount).toBe(2);
    expect(card.walkingToPickupByMe).toBe(true);
    expect(card.walkingToPickupAgeLabel).toBe('about 5 minutes ago');
    expect(card.canMarkWalkingToPickup).toBe(false);
    expect(card.canClearWalkingToPickup).toBe(true);
  });

  it('hides clear on-the-way once waiting or boarded', () => {
    const waiting = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      walkingToPickupByMe: true,
      waitingAtPickupByMe: true,
      canClearWalkingToPickup: true,
    });
    expect(waiting.canClearWalkingToPickup).toBe(false);

    const boarded = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      walkingToPickupByMe: true,
      boardedByMe: true,
      canClearWalkingToPickup: true,
    });
    expect(boarded.canClearWalkingToPickup).toBe(false);
  });

  it('notes a mapped public landmark when catalogue coords are present', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      meetingPlaceId: 'gb-sol-station',
      meetingPlaceApproxLatitude: 52.4144,
      meetingPlaceApproxLongitude: -1.7559,
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
    });
    expect(card.meetingPlaceId).toBe('gb-sol-station');
    expect(card.timingNote).toMatch(/public landmark pin/i);
  });

  it('exposes worksite public coords for destination map pins', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      worksiteApproxLatitude: 52.4862,
      worksiteApproxLongitude: -1.8904,
      meetingPlaceId: 'gb-sol-station',
      meetingPlaceApproxLatitude: 52.4144,
      meetingPlaceApproxLongitude: -1.7559,
    });
    expect(card.worksiteApproxLatitude).toBe(52.4862);
    expect(card.worksiteApproxLongitude).toBe(-1.8904);
    expect(card.timingNote).toMatch(/pickup and worksite have public map pins/i);
    expect(card.summaryCopy).toContain(
      'Pickup map: https://www.google.com/maps/search/?api=1&query=Solihull%20station%20entrance%4052.4144%2C-1.7559',
    );
    expect(card.summaryCopy).toContain(
      'Worksite map: https://www.google.com/maps/search/?api=1&query=Riverside%20Gate%4052.4862%2C-1.8904',
    );
    expect(card.summaryCopy).toContain('Map links are public landmarks, not live GPS.');
  });

  it('marks driver en-route without claiming live traffic ETA', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDepartedForPickupAt: '2026-12-15T07:05:00.000Z',
      canMarkDriverEnRoute: true,
      canClearDriverEnRoute: true,
      canMarkDriverArrived: true,
      now: '2026-12-15T07:12:00.000Z',
    });
    expect(card.driverEnRouteToPickup).toBe(true);
    expect(card.canMarkDriverEnRoute).toBe(false);
    expect(card.canClearDriverEnRoute).toBe(true);
    expect(card.canMarkDriverArrived).toBe(true);
    expect(card.driverEnRouteAgeLabel).toBe('about 7 minutes ago');
    expect(card.progressLabel).toMatch(/heading to pickup · about 7 minutes ago/i);
    expect(card.timingNote).toMatch(/heading to the agreed pickup/i);
  });

  it('warns when an active manual trip signal may be out of date', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDepartedForPickupAt: '2026-12-15T06:40:00.000Z',
      canClearDriverEnRoute: true,
      canMarkDriverArrived: true,
      now: '2026-12-15T07:05:00.000Z',
    });
    expect(card.driverEnRouteToPickup).toBe(true);
    expect(card.driverEnRouteAgeLabel).toBe('about 25 minutes ago');
    expect(card.driverEnRouteMayBeStale).toBe(true);
    expect(card.progressLabel).toMatch(/heading to pickup · about 25 minutes ago$/i);
    expect(card.lastRefreshedLabel).toBe('Last refreshed about 25 minutes ago');
    expect(card.progressStaleHint).toBe('may be out of date');
    expect(card.suggestRefreshStaleSignal).toBe(true);
    expect(card.suggestRefreshStaleSignalLabel).toMatch(
      /confirm it is still accurate/i,
    );
  });

  it('uses a shorter stale threshold for looking micro-signals', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtPickupAt: '2026-12-15T07:00:00.000Z',
      driverLookingAtPickupAt: '2026-12-15T07:00:00.000Z',
      now: '2026-12-15T07:12:00.000Z',
    });
    expect(card.driverLookingAgeLabel).toBe('about 12 minutes ago');
    expect(card.driverLookingMayBeStale).toBe(true);
    expect(card.driverArrivedAtPickupAgeLabel).toBe('about 12 minutes ago');
    expect(card.driverArrivedAtPickupMayBeStale).toBe(false);
  });

  it('uses a readiness stale threshold for waiting-at-pickup', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      waitingAtPickupByMe: true,
      waitingAtPickupAt: '2026-12-15T07:00:00.000Z',
      now: '2026-12-15T07:16:00.000Z',
    });
    expect(card.waitingAtPickupAgeLabel).toBe('about 16 minutes ago');
    expect(card.waitingAtPickupMayBeStale).toBe(true);
  });

  it('suggests reconfirming a stale passenger readiness mark', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      waitingAtPickupByMe: true,
      waitingAtPickupAt: '2026-12-15T07:00:00.000Z',
      canClearWaitingAtPickup: true,
      now: '2026-12-15T07:16:00.000Z',
    });
    expect(card.waitingAtPickupMayBeStale).toBe(true);
    expect(card.suggestRefreshStaleReadiness).toBe(true);
    expect(card.suggestRefreshStaleWaitingAtPickup).toBe(true);
    expect(card.suggestRefreshStaleWalkingToPickup).toBe(false);
    expect(card.suggestRefreshStaleReadinessLabel).toMatch(
      /confirm each stale mark/i,
    );
  });

  it('suggests per-row reconfirm when waiting and spotted are both stale', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      waitingAtPickupByMe: true,
      waitingAtPickupAt: '2026-12-15T07:00:00.000Z',
      canClearWaitingAtPickup: true,
      spottedVehicleByMe: true,
      spottedVehicleAt: '2026-12-15T07:00:00.000Z',
      canClearSpottedVehicle: true,
      now: '2026-12-15T07:16:00.000Z',
    });
    expect(card.suggestRefreshStaleWaitingAtPickup).toBe(true);
    expect(card.suggestRefreshStaleSpottedVehicle).toBe(true);
    expect(card.suggestRefreshStaleBoarded).toBe(false);
    expect(card.suggestRefreshStaleReadiness).toBe(true);
  });

  it('suggests reconfirming a stale driver delay estimate', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDelayedAt: '2026-12-15T06:40:00.000Z',
      driverDelayMinutes: 10,
      canClearDriverDelayed: true,
      now: '2026-12-15T07:05:00.000Z',
    });
    expect(card.driverDelayedMayBeStale).toBe(true);
    expect(card.suggestRefreshStaleDriverDelayed).toBe(true);
    expect(card.suggestRefreshStalePassengerDelayed).toBe(false);
    expect(card.suggestRefreshStaleDelayLabel).toMatch(
      /confirm it is still accurate/i,
    );
  });

  it('suggests reconfirming a stale skip-today mark', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      skippedTodayByMe: true,
      skippedTodayAt: '2026-12-15T06:40:00.000Z',
      canClearSkipToday: true,
      now: '2026-12-15T07:05:00.000Z',
    });
    expect(card.skippedTodayAgeLabel).toBe('about 25 minutes ago');
    expect(card.skippedTodayMayBeStale).toBe(true);
    expect(card.suggestRefreshStaleSkipToday).toBe(true);
    expect(card.suggestRefreshStaleSkipTodayLabel).toMatch(
      /still cannot make this pickup/i,
    );
  });

  it('suggests reconfirming a stale pickup acknowledgement', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      meetingPointAcknowledgedByMe: true,
      meetingPointAcknowledgedAt: '2026-12-15T06:40:00.000Z',
      canClearMeetingPointAcknowledged: true,
      now: '2026-12-15T07:05:00.000Z',
    });
    expect(card.meetingPointAcknowledgedAgeLabel).toBe('about 25 minutes ago');
    expect(card.meetingPointAcknowledgedMayBeStale).toBe(true);
    expect(card.suggestRefreshStaleMeetingPointAck).toBe(true);
    expect(card.suggestRefreshStaleMeetingPointAckLabel).toMatch(
      /confirm it is still accurate/i,
    );
  });

  it('suggests reconfirming a stale thank-you mark', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T08:00:00.000Z',
      thankedByMe: true,
      thankedDriverAt: '2026-12-15T08:05:00.000Z',
      canClearThanks: true,
      now: '2026-12-15T08:30:00.000Z',
    });
    expect(card.thankedDriverAgeLabel).toBe('about 25 minutes ago');
    expect(card.thankedDriverMayBeStale).toBe(true);
    expect(card.suggestRefreshStaleThanks).toBe(true);
    expect(card.suggestRefreshStaleThanksLabel).toMatch(
      /confirm it is still accurate/i,
    );
  });

  it('suggests reconfirming stale commute feedback', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T08:00:00.000Z',
      feedbackSubmittedAt: '2026-12-15T08:05:00.000Z',
      canClearFeedback: true,
      feedbackTargets: [
        {
          profileId: 'p-driver',
          firstName: 'Amina',
          alreadySubmitted: true,
          submittedAt: '2026-12-15T08:05:00.000Z',
        },
      ],
      now: '2026-12-15T08:30:00.000Z',
    });
    expect(card.feedbackSubmittedAgeLabel).toBe('about 25 minutes ago');
    expect(card.feedbackSubmittedMayBeStale).toBe(true);
    expect(card.canClearFeedback).toBe(true);
    expect(card.feedbackTargets[0]?.canClear).toBe(true);
    expect(card.suggestRefreshStaleFeedback).toBe(true);
    expect(card.feedbackTargets[0]?.submittedMayBeStale).toBe(true);
    expect(card.feedbackTargets[0]?.suggestRefreshStale).toBe(true);
    expect(card.suggestRefreshStaleFeedbackLabel).toMatch(
      /confirm each stale colleague mark/i,
    );
    expect(card.suggestRefreshStaleFeedbackLabel).toMatch(/or clear it if not/i);
  });

  it('suggests per-target reconfirm when only one feedback row is stale', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T08:00:00.000Z',
      feedbackSubmittedAt: '2026-12-15T08:20:00.000Z',
      canClearFeedback: true,
      feedbackTargets: [
        {
          profileId: 'p-driver',
          firstName: 'Amina',
          alreadySubmitted: true,
          submittedAt: '2026-12-15T08:05:00.000Z',
        },
        {
          profileId: 'p-colleague',
          firstName: 'Jordan',
          alreadySubmitted: true,
          submittedAt: '2026-12-15T08:20:00.000Z',
        },
      ],
      now: '2026-12-15T08:30:00.000Z',
    });
    expect(card.feedbackTargets[0]?.suggestRefreshStale).toBe(true);
    expect(card.feedbackTargets[0]?.canClear).toBe(true);
    expect(card.feedbackTargets[1]?.suggestRefreshStale).toBe(false);
    expect(card.feedbackTargets[1]?.canClear).toBe(true);
    expect(card.suggestRefreshStaleFeedback).toBe(true);
  });

  it('exposes clearable feedback targets after submission', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T08:00:00.000Z',
      canClearFeedback: true,
      feedbackTargets: [
        {
          profileId: 'p-driver',
          firstName: 'Amina',
          alreadySubmitted: true,
          submittedAt: '2026-12-15T08:05:00.000Z',
        },
        {
          profileId: 'p-colleague',
          firstName: 'Jordan',
          alreadySubmitted: false,
        },
      ],
      now: '2026-12-15T08:10:00.000Z',
    });
    expect(card.canClearFeedback).toBe(true);
    expect(card.feedbackTargets[0]?.canClear).toBe(true);
    expect(card.feedbackTargets[1]?.canClear).toBe(false);
  });

  it('keeps clear-all available when several feedback rows are submitted', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T08:00:00.000Z',
      canClearFeedback: true,
      feedbackTargets: [
        {
          profileId: 'p-driver',
          firstName: 'Amina',
          alreadySubmitted: true,
          submittedAt: '2026-12-15T08:05:00.000Z',
        },
        {
          profileId: 'p-colleague',
          firstName: 'Jordan',
          alreadySubmitted: true,
          submittedAt: '2026-12-15T08:06:00.000Z',
        },
      ],
      now: '2026-12-15T08:10:00.000Z',
    });
    expect(card.canClearFeedback).toBe(true);
    expect(card.feedbackTargets.every((target) => target.canClear)).toBe(true);
  });

  it('exposes submitted feedback tags and change affordance', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T08:00:00.000Z',
      canClearFeedback: true,
      canChangeFeedback: true,
      feedbackTargets: [
        {
          profileId: 'p-driver',
          firstName: 'Amina',
          alreadySubmitted: true,
          submittedAt: '2026-12-15T08:05:00.000Z',
          tags: ['ready_on_time', 'respectful'],
          tagLabels: ['Ready on time', 'Respectful'],
        },
      ],
      now: '2026-12-15T08:10:00.000Z',
    });
    expect(card.canChangeFeedback).toBe(true);
    expect(card.feedbackTargets[0]?.canChangeTags).toBe(true);
    expect(card.feedbackTargets[0]?.tags).toEqual(['ready_on_time', 'respectful']);
    expect(card.feedbackTargets[0]?.tagLabels).toEqual(['Ready on time', 'Respectful']);
  });

  it('uses a longer stale threshold for boarded and worksite arrivals', () => {
    const boarded = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      boardedByMe: true,
      boardedAt: '2026-12-15T07:00:00.000Z',
      now: '2026-12-15T07:25:00.000Z',
    });
    expect(boarded.boardedAgeLabel).toBe('about 25 minutes ago');
    expect(boarded.boardedMayBeStale).toBe(false);

    const worksite = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtWorksiteAt: '2026-12-15T07:00:00.000Z',
      now: '2026-12-15T07:32:00.000Z',
    });
    expect(worksite.driverArrivedAtWorksiteAgeLabel).toBe('about 32 minutes ago');
    expect(worksite.driverArrivedAtWorksiteMayBeStale).toBe(true);
  });

  it('hides clear heading-to-pickup after arrival at pickup', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDepartedForPickupAt: '2026-12-15T07:05:00.000Z',
      driverArrivedAtPickupAt: '2026-12-15T07:12:00.000Z',
      canClearDriverEnRoute: true,
    });
    expect(card.canClearDriverEnRoute).toBe(false);
  });

  it('marks driver arrived at pickup without claiming live traffic ETA', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDepartedForPickupAt: '2026-12-15T07:05:00.000Z',
      driverArrivedAtPickupAt: '2026-12-15T07:12:00.000Z',
      canMarkDriverArrived: true,
      canClearDriverArrived: true,
      canMarkJourneyUnderway: true,
      now: '2026-12-15T07:15:00.000Z',
    });
    expect(card.driverArrivedAtPickup).toBe(true);
    expect(card.driverEnRouteToPickup).toBe(false);
    expect(card.canMarkDriverArrived).toBe(false);
    expect(card.canClearDriverArrived).toBe(true);
    expect(card.canMarkJourneyUnderway).toBe(true);
    expect(card.driverArrivedAtPickupAgeLabel).toBe('about 3 minutes ago');
    expect(card.progressLabel).toMatch(/driver at pickup · about 3 minutes ago/i);
    expect(card.timingNote).toMatch(/arrival at the agreed pickup/i);
  });

  it('hides clear arrived-at-pickup after looking for passenger', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverArrivedAtPickupAt: '2026-12-15T07:12:00.000Z',
      driverLookingAtPickupAt: '2026-12-15T07:13:00.000Z',
      canClearDriverArrived: true,
    });
    expect(card.canClearDriverArrived).toBe(false);
  });

  it('marks commute underway to worksite without claiming live traffic ETA', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDepartedForPickupAt: '2026-12-15T07:05:00.000Z',
      driverArrivedAtPickupAt: '2026-12-15T07:12:00.000Z',
      driverUnderwayToWorksiteAt: '2026-12-15T07:18:00.000Z',
      canMarkJourneyUnderway: true,
      canClearJourneyUnderway: true,
      canMarkArrivedAtWorksite: true,
      now: '2026-12-15T07:28:00.000Z',
    });
    expect(card.driverUnderwayToWorksite).toBe(true);
    expect(card.driverArrivedAtPickup).toBe(false);
    expect(card.canMarkJourneyUnderway).toBe(false);
    expect(card.canClearJourneyUnderway).toBe(true);
    expect(card.canMarkArrivedAtWorksite).toBe(true);
    expect(card.driverUnderwayAgeLabel).toBe('about 10 minutes ago');
    expect(card.progressLabel).toMatch(/commute underway to worksite · about 10 minutes ago/i);
    expect(card.timingNote).toMatch(/underway/i);
  });

  it('hides clear underway after worksite arrival', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverUnderwayToWorksiteAt: '2026-12-15T07:18:00.000Z',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      canClearJourneyUnderway: true,
    });
    expect(card.canClearJourneyUnderway).toBe(false);
  });

  it('marks arrived at worksite without claiming live GPS confirmation', () => {
    const card = buildJourneyTripCard({
      departureWindow: '07:10-07:25',
      meetingPointLabel: 'Solihull station entrance',
      worksiteName: 'Riverside Gate',
      workplaceName: 'Green Corridor',
      driverDepartedForPickupAt: '2026-12-15T07:05:00.000Z',
      driverArrivedAtPickupAt: '2026-12-15T07:12:00.000Z',
      driverUnderwayToWorksiteAt: '2026-12-15T07:18:00.000Z',
      driverArrivedAtWorksiteAt: '2026-12-15T07:42:00.000Z',
      canMarkArrivedAtWorksite: true,
      canClearArrivedAtWorksite: true,
      now: '2026-12-15T07:47:00.000Z',
    });
    expect(card.driverArrivedAtWorksite).toBe(true);
    expect(card.driverUnderwayToWorksite).toBe(false);
    expect(card.canMarkArrivedAtWorksite).toBe(false);
    expect(card.canClearArrivedAtWorksite).toBe(true);
    expect(card.progressPhase).toBe('arrived_at_worksite');
    expect(card.driverArrivedAtWorksiteAgeLabel).toBe('about 5 minutes ago');
    expect(card.progressLabel).toMatch(/arrived at worksite · about 5 minutes ago/i);
    expect(
      card.progressSteps
        .filter((step) => step.id !== 'completed')
        .every((step) => step.done),
    ).toBe(true);
    expect(card.progressSteps.find((step) => step.id === 'completed')?.done)
      .toBe(false);
    expect(card.timingNote).toMatch(/arrival at worksite/i);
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
