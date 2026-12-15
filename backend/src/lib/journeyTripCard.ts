import { parseDepartureWindow } from './jobs/generateJourneys';

export type JourneyTripCard = {
  meetingPointLabel: string | null;
  meetingPlaceId: string | null;
  meetingPlaceApproxLatitude: number | null;
  meetingPlaceApproxLongitude: number | null;
  meetingPointAcknowledgedCount: number;
  meetingPointAcknowledgedByMe: boolean;
  driverDepartedForPickupAt: string | null;
  driverArrivedAtPickupAt: string | null;
  driverUnderwayToWorksiteAt: string | null;
  driverEnRouteToPickup: boolean;
  driverArrivedAtPickup: boolean;
  driverUnderwayToWorksite: boolean;
  canMarkDriverEnRoute: boolean;
  canMarkDriverArrived: boolean;
  canMarkJourneyUnderway: boolean;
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
  driverDepartedForPickupAt?: Date | string | null;
  driverArrivedAtPickupAt?: Date | string | null;
  driverUnderwayToWorksiteAt?: Date | string | null;
  canMarkDriverEnRoute?: boolean;
  canMarkDriverArrived?: boolean;
  canMarkJourneyUnderway?: boolean;
}): JourneyTripCard {
  const window = parseDepartureWindow(input.departureWindow);
  const arrival = input.plannedWorksiteArrivalMinutes ?? null;
  const hasMappedLandmark =
    Boolean(input.meetingPlaceId)
    && input.meetingPlaceApproxLatitude != null
    && input.meetingPlaceApproxLongitude != null;
  const underwayAt = input.driverUnderwayToWorksiteAt
    ? new Date(input.driverUnderwayToWorksiteAt).toISOString()
    : null;
  const arrivedAt = input.driverArrivedAtPickupAt
    ? new Date(input.driverArrivedAtPickupAt).toISOString()
    : null;
  const departedAt = input.driverDepartedForPickupAt
    ? new Date(input.driverDepartedForPickupAt).toISOString()
    : null;
  const underway = Boolean(underwayAt);
  const arrived = Boolean(arrivedAt) && !underway;
  const enRoute = Boolean(departedAt) && !arrivedAt && !underway;
  let timingNote =
    'Times are the Circle plan for this journey, not live traffic ETA. Live map tracking comes later.';
  if (underway) {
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
    driverDepartedForPickupAt: departedAt,
    driverArrivedAtPickupAt: arrivedAt,
    driverUnderwayToWorksiteAt: underwayAt,
    driverEnRouteToPickup: enRoute,
    driverArrivedAtPickup: arrived,
    driverUnderwayToWorksite: underway,
    canMarkDriverEnRoute:
      Boolean(input.canMarkDriverEnRoute) && !departedAt && !arrivedAt && !underway,
    canMarkDriverArrived: Boolean(input.canMarkDriverArrived) && !arrivedAt && !underway,
    canMarkJourneyUnderway: Boolean(input.canMarkJourneyUnderway) && !underway,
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
