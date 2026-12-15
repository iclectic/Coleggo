import { parseDepartureWindow } from './jobs/generateJourneys';

export type JourneyTripCard = {
  meetingPointLabel: string | null;
  meetingPlaceId: string | null;
  meetingPlaceApproxLatitude: number | null;
  meetingPlaceApproxLongitude: number | null;
  meetingPointAcknowledgedCount: number;
  meetingPointAcknowledgedByMe: boolean;
  waitingAtPickupCount: number;
  waitingAtPickupByMe: boolean;
  canMarkWaitingAtPickup: boolean;
  driverDepartedForPickupAt: string | null;
  driverArrivedAtPickupAt: string | null;
  driverUnderwayToWorksiteAt: string | null;
  driverArrivedAtWorksiteAt: string | null;
  driverEnRouteToPickup: boolean;
  driverArrivedAtPickup: boolean;
  driverUnderwayToWorksite: boolean;
  driverArrivedAtWorksite: boolean;
  canMarkDriverEnRoute: boolean;
  canMarkDriverArrived: boolean;
  canMarkJourneyUnderway: boolean;
  canMarkArrivedAtWorksite: boolean;
  departureWindow: string;
  departureWindowStartMinutes: number | null;
  departureWindowEndMinutes: number | null;
  plannedWorksiteArrivalMinutes: number | null;
  worksiteName: string;
  workplaceName: string;
  driverFirstName: string | null;
  vehicleSummary: string | null;
  /** Honest copy: planned timetable, not live GPS traffic ETA. */
  timingNote: string;
};

export function buildJourneyTripCard(input: {
  departureWindow: string;
  meetingPointLabel: string | null | undefined;
  meetingPlaceId?: string | null;
  meetingPlaceApproxLatitude?: number | null;
  meetingPlaceApproxLongitude?: number | null;
  worksiteName: string;
  workplaceName: string;
  driverFirstName?: string | null;
  vehicleSummary?: string | null;
  plannedWorksiteArrivalMinutes?: number | null;
  meetingPointAcknowledgedCount?: number;
  meetingPointAcknowledgedByMe?: boolean;
  waitingAtPickupCount?: number;
  waitingAtPickupByMe?: boolean;
  canMarkWaitingAtPickup?: boolean;
  driverDepartedForPickupAt?: Date | string | null;
  driverArrivedAtPickupAt?: Date | string | null;
  driverUnderwayToWorksiteAt?: Date | string | null;
  driverArrivedAtWorksiteAt?: Date | string | null;
  canMarkDriverEnRoute?: boolean;
  canMarkDriverArrived?: boolean;
  canMarkJourneyUnderway?: boolean;
  canMarkArrivedAtWorksite?: boolean;
}): JourneyTripCard {
  const window = parseDepartureWindow(input.departureWindow);
  const arrival = input.plannedWorksiteArrivalMinutes ?? null;
  const hasMappedLandmark =
    Boolean(input.meetingPlaceId)
    && input.meetingPlaceApproxLatitude != null
    && input.meetingPlaceApproxLongitude != null;
  const arrivedWorksiteAt = input.driverArrivedAtWorksiteAt
    ? new Date(input.driverArrivedAtWorksiteAt).toISOString()
    : null;
  const underwayAt = input.driverUnderwayToWorksiteAt
    ? new Date(input.driverUnderwayToWorksiteAt).toISOString()
    : null;
  const arrivedAt = input.driverArrivedAtPickupAt
    ? new Date(input.driverArrivedAtPickupAt).toISOString()
    : null;
  const departedAt = input.driverDepartedForPickupAt
    ? new Date(input.driverDepartedForPickupAt).toISOString()
    : null;
  const arrivedWorksite = Boolean(arrivedWorksiteAt);
  const underway = Boolean(underwayAt) && !arrivedWorksite;
  const arrived = Boolean(arrivedAt) && !underwayAt && !arrivedWorksite;
  const enRoute = Boolean(departedAt) && !arrivedAt && !underwayAt && !arrivedWorksite;
  let timingNote =
    'Times are the Circle plan for this journey, not live traffic ETA. Live map tracking comes later.';
  if (arrivedWorksite) {
    timingNote =
      'Driver has marked arrival at worksite. This is a manual signal, not live GPS confirmation.';
  } else if (underway) {
    timingNote =
      'Commute to worksite is underway. Planned worksite arrival is still the Circle timetable, not live traffic ETA.';
  } else if (arrived) {
    timingNote =
      'Driver has marked arrival at the agreed pickup. Worksite arrival is still the Circle plan, not live traffic ETA.';
  } else if (enRoute) {
    timingNote =
      'Driver has marked heading to the agreed pickup. Arrival window is still the Circle plan, not live traffic ETA.';
  } else if (hasMappedLandmark) {
    timingNote =
      'Times are the Circle plan for this journey, not live traffic ETA. Pickup has a public landmark pin for a future map view.';
  }
  return {
    meetingPointLabel: input.meetingPointLabel?.trim() || null,
    meetingPlaceId: input.meetingPlaceId ?? null,
    meetingPlaceApproxLatitude: input.meetingPlaceApproxLatitude ?? null,
    meetingPlaceApproxLongitude: input.meetingPlaceApproxLongitude ?? null,
    meetingPointAcknowledgedCount: input.meetingPointAcknowledgedCount ?? 0,
    meetingPointAcknowledgedByMe: input.meetingPointAcknowledgedByMe ?? false,
    waitingAtPickupCount: input.waitingAtPickupCount ?? 0,
    waitingAtPickupByMe: input.waitingAtPickupByMe ?? false,
    canMarkWaitingAtPickup:
      Boolean(input.canMarkWaitingAtPickup) && !input.waitingAtPickupByMe && !arrivedWorksite,
    driverDepartedForPickupAt: departedAt,
    driverArrivedAtPickupAt: arrivedAt,
    driverUnderwayToWorksiteAt: underwayAt,
    driverArrivedAtWorksiteAt: arrivedWorksiteAt,
    driverEnRouteToPickup: enRoute,
    driverArrivedAtPickup: arrived,
    driverUnderwayToWorksite: underway,
    driverArrivedAtWorksite: arrivedWorksite,
    canMarkDriverEnRoute:
      Boolean(input.canMarkDriverEnRoute)
      && !departedAt
      && !arrivedAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canMarkDriverArrived:
      Boolean(input.canMarkDriverArrived)
      && !arrivedAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canMarkJourneyUnderway:
      Boolean(input.canMarkJourneyUnderway) && !underwayAt && !arrivedWorksiteAt,
    canMarkArrivedAtWorksite:
      Boolean(input.canMarkArrivedAtWorksite) && !arrivedWorksiteAt,
    departureWindow: input.departureWindow,
    departureWindowStartMinutes: window?.start ?? null,
    departureWindowEndMinutes: window?.end ?? null,
    plannedWorksiteArrivalMinutes: arrival,
    worksiteName: input.worksiteName,
    workplaceName: input.workplaceName,
    driverFirstName: input.driverFirstName ?? null,
    vehicleSummary: input.vehicleSummary?.trim() || null,
    timingNote,
  };
}
