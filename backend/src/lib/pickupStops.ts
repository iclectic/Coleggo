import { resolveCircleMeetingPlace } from './meetingPlaces';

export const MAX_PICKUP_STOPS = 6;

export type PickupStopInput = {
  label?: string | null;
  meetingPlaceId?: string | null;
};

export type ResolvedPickupStop = {
  sequence: number;
  label: string;
  meetingPlaceId: string | null;
  approxLatitude: number | null;
  approxLongitude: number | null;
};

const PRIVATE_LABEL =
  /\b(flat|apartment|apt\.?|house|driveway|door|postcode|home)\b/i;

/** Public pickup labels only. Exact home addresses are rejected. */
export function looksLikePrivatePickup(label: string): boolean {
  const trimmed = label.trim();
  return PRIVATE_LABEL.test(trimmed) || /^\d+\s/.test(trimmed);
}

export function resolvePickupStops(
  stops: PickupStopInput[],
): ResolvedPickupStop[] | { error: string } {
  if (stops.length < 1) {
    return { error: 'Add at least one public pickup stop.' };
  }
  if (stops.length > MAX_PICKUP_STOPS) {
    return { error: `A Circle can have at most ${MAX_PICKUP_STOPS} public pickup stops.` };
  }
  const resolved: ResolvedPickupStop[] = [];
  for (const [index, stop] of stops.entries()) {
    const place = resolveCircleMeetingPlace({
      meetingPlaceId: stop.meetingPlaceId,
      meetingPointLabel: stop.label,
    });
    if ('error' in place) return place;
    const label = place.meetingPointLabel?.trim() ?? '';
    if (label.length < 3) {
      return { error: 'Each pickup stop needs a public place name.' };
    }
    if (looksLikePrivatePickup(label)) {
      return { error: 'Use a public pickup stop, not a home address.' };
    }
    resolved.push({
      sequence: index + 1,
      label,
      meetingPlaceId: place.meetingPlaceId,
      approxLatitude: place.meetingPlaceApproxLatitude,
      approxLongitude: place.meetingPlaceApproxLongitude,
    });
  }
  return resolved;
}

/** Active members must fit in the Circle seat count. */
export function pickupSeatCheck(input: {
  seats: number;
  activeMemberCount: number;
}): { ok: boolean; seatsLeft: number } {
  const seats = Math.max(0, Math.round(input.seats));
  const taken = Math.max(0, Math.round(input.activeMemberCount));
  return { ok: taken <= seats, seatsLeft: Math.max(0, seats - taken) };
}
