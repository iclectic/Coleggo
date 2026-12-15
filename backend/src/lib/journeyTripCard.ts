import { parseDepartureWindow } from './jobs/generateJourneys';

export type JourneyTripCard = {
  meetingPointLabel: string | null;
  meetingPlaceId: string | null;
  meetingPlaceApproxLatitude: number | null;
  meetingPlaceApproxLongitude: number | null;
  meetingPointAcknowledgedCount: number;
  meetingPointAcknowledgedByMe: boolean;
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
}): JourneyTripCard {
  const window = parseDepartureWindow(input.departureWindow);
  const arrival = input.plannedWorksiteArrivalMinutes ?? null;
  const hasMappedLandmark =
    Boolean(input.meetingPlaceId)
    && input.meetingPlaceApproxLatitude != null
    && input.meetingPlaceApproxLongitude != null;
  return {
    meetingPointLabel: input.meetingPointLabel?.trim() || null,
    meetingPlaceId: input.meetingPlaceId ?? null,
    meetingPlaceApproxLatitude: input.meetingPlaceApproxLatitude ?? null,
    meetingPlaceApproxLongitude: input.meetingPlaceApproxLongitude ?? null,
    meetingPointAcknowledgedCount: input.meetingPointAcknowledgedCount ?? 0,
    meetingPointAcknowledgedByMe: input.meetingPointAcknowledgedByMe ?? false,
    departureWindow: input.departureWindow,
    departureWindowStartMinutes: window?.start ?? null,
    departureWindowEndMinutes: window?.end ?? null,
    plannedWorksiteArrivalMinutes: arrival,
    worksiteName: input.worksiteName,
    workplaceName: input.workplaceName,
    driverFirstName: input.driverFirstName ?? null,
    vehicleSummary: input.vehicleSummary?.trim() || null,
    timingNote: hasMappedLandmark
      ? 'Times are the Circle plan for this journey, not live traffic ETA. Pickup has a public landmark pin for a future map view.'
      : 'Times are the Circle plan for this journey, not live traffic ETA. Live map tracking comes later.',
  };
}
