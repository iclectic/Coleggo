import { AttendanceStatus, JourneyState } from '@prisma/client';
import { computeLateCancellationRate, computeMedianTimeToConfirmMinutes } from './efficiencyMetrics';

describe('efficiencyMetrics', () => {
  it('computes late cancellation rate inside the two-hour window', () => {
    const scheduledFor = new Date('2026-11-28T09:00:00.000Z');
    const rate = computeLateCancellationRate([
      {
        id: 'j1',
        circleId: 'c1',
        scheduledFor,
        state: JourneyState.cancelled,
        driverId: null,
        driverDepartedForPickupAt: null,
        driverArrivedAtPickupAt: null,
        driverLookingAtPickupAt: null,
        driverLastCallAt: null,
        driverReadyToBoardAt: null,
        driverUnderwayToWorksiteAt: null,
        driverArrivedAtWorksiteAt: null,
        driverDelayedAt: null,
        driverDelayMinutes: null,
        createdAt: new Date('2026-11-27T09:00:00.000Z'),
        cancellations: [{
          id: 'x',
          journeyId: 'j1',
          cancelledById: 'p1',
          reason: 'late',
          affectedPassengers: 1,
          createdAt: new Date('2026-11-28T08:00:00.000Z'),
        }],
      },
      {
        id: 'j2',
        circleId: 'c1',
        scheduledFor,
        state: JourneyState.cancelled,
        driverId: null,
        driverDepartedForPickupAt: null,
        driverArrivedAtPickupAt: null,
        driverLookingAtPickupAt: null,
        driverLastCallAt: null,
        driverReadyToBoardAt: null,
        driverUnderwayToWorksiteAt: null,
        driverArrivedAtWorksiteAt: null,
        driverDelayedAt: null,
        driverDelayMinutes: null,
        createdAt: new Date('2026-11-27T09:00:00.000Z'),
        cancellations: [{
          id: 'y',
          journeyId: 'j2',
          cancelledById: 'p1',
          reason: 'early',
          affectedPassengers: 0,
          createdAt: new Date('2026-11-27T12:00:00.000Z'),
        }],
      },
    ]);
    expect(rate).toBe(0.5);
  });

  it('computes median time to confirm', () => {
    const createdAt = new Date('2026-11-28T08:00:00.000Z');
    const median = computeMedianTimeToConfirmMinutes([
      {
        id: 'j1',
        circleId: 'c1',
        scheduledFor: createdAt,
        state: JourneyState.confirmed,
        driverId: null,
        driverDepartedForPickupAt: null,
        driverArrivedAtPickupAt: null,
        driverLookingAtPickupAt: null,
        driverLastCallAt: null,
        driverReadyToBoardAt: null,
        driverUnderwayToWorksiteAt: null,
        driverArrivedAtWorksiteAt: null,
        driverDelayedAt: null,
        driverDelayMinutes: null,
        createdAt,
        attendances: [{
          id: 'a1',
          journeyId: 'j1',
          profileId: 'p1',
          status: AttendanceStatus.travelling,
          meetingPointAcknowledgedAt: null,
          walkingToPickupAt: null,
          waitingAtPickupAt: null,
          spottedVehicleAt: null,
          boardedAt: null,
          passengerArrivedAtWorksiteAt: null,
          passengerDelayedAt: null,
          passengerDelayMinutes: null,
          updatedAt: new Date('2026-11-28T08:30:00.000Z'),
        }],
      },
      {
        id: 'j2',
        circleId: 'c1',
        scheduledFor: createdAt,
        state: JourneyState.confirmed,
        driverId: null,
        driverDepartedForPickupAt: null,
        driverArrivedAtPickupAt: null,
        driverLookingAtPickupAt: null,
        driverLastCallAt: null,
        driverReadyToBoardAt: null,
        driverUnderwayToWorksiteAt: null,
        driverArrivedAtWorksiteAt: null,
        driverDelayedAt: null,
        driverDelayMinutes: null,
        createdAt,
        attendances: [{
          id: 'a2',
          journeyId: 'j2',
          profileId: 'p1',
          status: AttendanceStatus.travelling,
          meetingPointAcknowledgedAt: null,
          walkingToPickupAt: null,
          waitingAtPickupAt: null,
          spottedVehicleAt: null,
          boardedAt: null,
          passengerArrivedAtWorksiteAt: null,
          passengerDelayedAt: null,
          passengerDelayMinutes: null,
          updatedAt: new Date('2026-11-28T09:00:00.000Z'),
        }],
      },
    ]);
    expect(median).toBe(45);
  });
});
