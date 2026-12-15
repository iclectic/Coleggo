import { composeThanksCostShareNudge } from './costShareSuggestion';
import { parseDepartureWindow } from './jobs/generateJourneys';
import { isPastWorkingDay, workingDayExpiresAt } from './workingDayExpiry';
import { completedTripContextRoute } from './tripDeepLink';
import { buildPickupMapsUrl, buildWorksiteMapsUrl } from './tripSummaryMaps';

export type TripProgressPhase =
  | 'planned'
  | 'driver_en_route_to_pickup'
  | 'driver_at_pickup'
  | 'passengers_boarded'
  | 'commute_underway'
  | 'passengers_at_worksite'
  | 'arrived_at_worksite'
  | 'completed';

export type TripProgressStep = {
  id: TripProgressPhase;
  label: string;
  done: boolean;
  current: boolean;
};

export type JourneyTripCard = {
  meetingPointLabel: string | null;
  /** Short public recognition tip at pickup (never a home address). */
  pickupRecognitionNote: string | null;
  meetingPlaceId: string | null;
  meetingPlaceApproxLatitude: number | null;
  meetingPlaceApproxLongitude: number | null;
  meetingPointAcknowledgedCount: number;
  meetingPointAcknowledgedByMe: boolean;
  canClearMeetingPointAcknowledged: boolean;
  /** First names of colleagues who acknowledged the agreed public pickup. */
  meetingPointAcknowledgedMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable ack roster, for example "Alex and Jordan acknowledged this pickup". */
  meetingPointAcknowledgedLabel: string | null;
  waitingAtPickupCount: number;
  waitingAtPickupByMe: boolean;
  canMarkWaitingAtPickup: boolean;
  /** True when the passenger should wait at pickup after the driver arrived. */
  suggestMarkWaitingAtPickup: boolean;
  /** Prompt copy when suggestMarkWaitingAtPickup is true. */
  suggestMarkWaitingAtPickupLabel: string | null;
  canClearWaitingAtPickup: boolean;
  /** First names of colleagues waiting at the agreed public pickup. */
  waitingAtPickupMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable waiting roster, for example "Alex and Jordan are waiting at pickup". */
  waitingAtPickupLabel: string | null;
  spottedVehicleCount: number;
  spottedVehicleByMe: boolean;
  canMarkSpottedVehicle: boolean;
  canClearSpottedVehicle: boolean;
  /** First names of colleagues who can see the vehicle at pickup. */
  spottedVehicleMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable spotted roster, for example "Alex and Jordan can see the vehicle". */
  spottedVehicleLabel: string | null;
  walkingToPickupCount: number;
  walkingToPickupByMe: boolean;
  canMarkWalkingToPickup: boolean;
  canClearWalkingToPickup: boolean;
  /** First names of colleagues on the way to the agreed public pickup. */
  walkingToPickupMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable walking roster, for example "Alex and Jordan are on the way to pickup". */
  walkingToPickupLabel: string | null;
  boardedCount: number;
  boardedByMe: boolean;
  canMarkBoarded: boolean;
  /** True when the passenger should board after driver ready/last call. */
  suggestMarkBoarded: boolean;
  /** Prompt copy when suggestMarkBoarded is true. */
  suggestMarkBoardedLabel: string | null;
  canClearBoarded: boolean;
  /** First names of colleagues who have boarded for this pickup. */
  boardedMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable boarded roster, for example "Alex and Jordan have boarded". */
  boardedLabel: string | null;
  passengerArrivedAtWorksiteCount: number;
  passengerArrivedAtWorksiteByMe: boolean;
  canMarkPassengerArrivedAtWorksite: boolean;
  canClearPassengerArrivedAtWorksite: boolean;
  /** First names of colleagues who marked arrival at worksite. */
  passengerArrivedAtWorksiteMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable passenger worksite roster, for example "Alex and Jordan have arrived at worksite". */
  passengerArrivedAtWorksiteLabel: string | null;
  /** True when every boarded colleague has marked worksite arrival and the driver has not. */
  allBoardedArrivedAtWorksite: boolean;
  /** Banner when all boarded colleagues have marked worksite arrival. */
  allBoardedArrivedAtWorksiteLabel: string | null;
  /** Circle seat capacity for this journey. */
  seatCapacity: number | null;
  /** Members confirmed travelling for this occurrence. */
  confirmedCount: number;
  confirmedByMe: boolean;
  /** First names of colleagues confirmed travelling (privacy-safe given names only). */
  confirmedMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable confirmed roster, for example "Alex and Jordan are confirmed for this journey". */
  confirmedLabel: string | null;
  /** Members who have not yet confirmed travelling (and have not skipped). */
  awaitingConfirmationCount: number;
  awaitingConfirmationByMe: boolean;
  /** First names of colleagues still to confirm (privacy-safe given names only). */
  awaitingConfirmationMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable awaiting roster, for example "Alex and Jordan have not confirmed yet". */
  awaitingConfirmationLabel: string | null;
  /** Human-readable seat fill, for example "2 of 4 seats confirmed · 1 boarded". */
  seatFillLabel: string | null;
  driverDepartedForPickupAt: string | null;
  driverArrivedAtPickupAt: string | null;
  driverLookingAtPickupAt: string | null;
  driverLastCallAt: string | null;
  driverReadyToBoardAt: string | null;
  driverUnderwayToWorksiteAt: string | null;
  driverArrivedAtWorksiteAt: string | null;
  driverEnRouteToPickup: boolean;
  driverArrivedAtPickup: boolean;
  driverLookingAtPickup: boolean;
  driverLastCall: boolean;
  driverReadyToBoard: boolean;
  driverUnderwayToWorksite: boolean;
  driverArrivedAtWorksite: boolean;
  canMarkDriverEnRoute: boolean;
  canClearDriverEnRoute: boolean;
  canMarkDriverArrived: boolean;
  canClearDriverArrived: boolean;
  canMarkDriverLooking: boolean;
  canClearDriverLooking: boolean;
  canMarkDriverLastCall: boolean;
  canClearDriverLastCall: boolean;
  canMarkDriverReadyToBoard: boolean;
  canClearDriverReadyToBoard: boolean;
  canMarkJourneyUnderway: boolean;
  canClearJourneyUnderway: boolean;
  /** True when every travelling passenger has boarded and the driver has not marked underway. */
  allTravellingBoarded: boolean;
  /** Banner copy when allTravellingBoarded is true. */
  allTravellingBoardedLabel: string | null;
  /** True when the driver should mark commute underway after all travelling passengers boarded. */
  suggestMarkJourneyUnderway: boolean;
  /** Prompt copy when suggestMarkJourneyUnderway is true. */
  suggestMarkJourneyUnderwayLabel: string | null;
  canMarkArrivedAtWorksite: boolean;
  canClearArrivedAtWorksite: boolean;
  /** True when the driver should confirm arrival after all boarded colleagues marked worksite arrival. */
  suggestMarkArrivedAtWorksite: boolean;
  /** Prompt copy when suggestMarkArrivedAtWorksite is true. */
  suggestMarkArrivedAtWorksiteLabel: string | null;
  /** True when the viewer still has pending peer feedback after worksite arrival. */
  suggestLeaveFeedback: boolean;
  /** Prompt copy when suggestLeaveFeedback is true. */
  suggestLeaveFeedbackLabel: string | null;
  /** True after the driver marks this commute complete. */
  journeyCompleted: boolean;
  /** When the driver marked this commute complete, if known. */
  journeyCompletedAt: string | null;
  /** Relative age for heading to pickup, for example "about 5 minutes ago". */
  driverEnRouteAgeLabel: string | null;
  driverEnRouteMayBeStale: boolean;
  /** Relative age for arrived at pickup, for example "about 5 minutes ago". */
  driverArrivedAtPickupAgeLabel: string | null;
  driverArrivedAtPickupMayBeStale: boolean;
  /** Relative age for looking-for-passenger, for example "about 5 minutes ago". */
  driverLookingAgeLabel: string | null;
  driverLookingMayBeStale: boolean;
  /** Relative age for last call at pickup, for example "about 5 minutes ago". */
  driverLastCallAgeLabel: string | null;
  driverLastCallMayBeStale: boolean;
  /** Relative age for ready-for-boarding, for example "about 5 minutes ago". */
  driverReadyToBoardAgeLabel: string | null;
  driverReadyToBoardMayBeStale: boolean;
  /** Relative age for the viewer's on-the-way-to-pickup signal. */
  walkingToPickupAgeLabel: string | null;
  walkingToPickupMayBeStale: boolean;
  /** Relative age for the viewer's waiting-at-pickup signal. */
  waitingAtPickupAgeLabel: string | null;
  waitingAtPickupMayBeStale: boolean;
  /** Relative age for the viewer's can-see-the-vehicle signal. */
  spottedVehicleAgeLabel: string | null;
  spottedVehicleMayBeStale: boolean;
  /** Relative age for the viewer's boarded signal. */
  boardedAgeLabel: string | null;
  boardedMayBeStale: boolean;
  /** Relative age for the viewer's arrived-at-worksite signal. */
  passengerArrivedAtWorksiteAgeLabel: string | null;
  passengerArrivedAtWorksiteMayBeStale: boolean;
  /** Relative age for the viewer's late-to-pickup estimate. */
  passengerDelayedAgeLabel: string | null;
  passengerDelayedMayBeStale: boolean;
  /** Relative age for the driver's running-late estimate. */
  driverDelayedAgeLabel: string | null;
  driverDelayedMayBeStale: boolean;
  /** Relative age for the viewer's pickup acknowledgement. */
  meetingPointAcknowledgedAgeLabel: string | null;
  meetingPointAcknowledgedMayBeStale: boolean;
  /** Relative age for the viewer's cannot-make-this-pickup skip. */
  skippedTodayAgeLabel: string | null;
  skippedTodayMayBeStale: boolean;
  /** Relative age for the viewer's thank-you to the driver. */
  thankedDriverAgeLabel: string | null;
  thankedDriverMayBeStale: boolean;
  /** Relative age for the viewer's latest commute feedback submission. */
  feedbackSubmittedAgeLabel: string | null;
  feedbackSubmittedMayBeStale: boolean;
  /** Relative age for commute underway, for example "about 5 minutes ago". */
  driverUnderwayAgeLabel: string | null;
  driverUnderwayMayBeStale: boolean;
  /** Relative age for worksite arrival, for example "about 5 minutes ago". */
  driverArrivedAtWorksiteAgeLabel: string | null;
  driverArrivedAtWorksiteMayBeStale: boolean;
  /** Relative age for commute complete, for example "about 5 minutes ago". */
  journeyCompletedAgeLabel: string | null;
  canMarkJourneyComplete: boolean;
  /** Own undo for commute-complete before the journey is archived. */
  canClearJourneyComplete: boolean;
  /** When this completed mark expires (start of next UTC day). */
  journeyCompleteExpiresAt: string | null;
  /** Short note that completed journeys archive after the working day. */
  journeyCompleteWorkingDayNote: string | null;
  /** True when the driver can close the commute after worksite arrival. */
  suggestMarkJourneyComplete: boolean;
  /** Prompt copy when suggestMarkJourneyComplete is true. */
  suggestMarkJourneyCompleteLabel: string | null;
  /** True when the completed commute should highlight the copyable trip summary. */
  suggestCopyTripSummary: boolean;
  /** Prompt copy when suggestCopyTripSummary is true. */
  suggestCopyTripSummaryLabel: string | null;
  /** Colleagues who thanked the driver after worksite arrival. */
  thanksCount: number;
  thankedByMe: boolean;
  canThankDriver: boolean;
  /** Own undo for a mistaken thank-you. */
  canClearThanks: boolean;
  /** When the viewer's thank-you expires (start of next UTC day). */
  thanksExpiresAt: string | null;
  /** Short note that thank-you marks clear after the working day. */
  thanksWorkingDayNote: string | null;
  thanksMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable thanks roster, for example "Alex and Jordan thanked the driver". */
  thanksLabel: string | null;
  /** True when every eligible passenger has thanked the driver after worksite arrival. */
  allEligibleThanked: boolean;
  /** Banner when every eligible passenger has thanked the driver. */
  allEligibleThankedLabel: string | null;
  /** Eligible colleagues who have not thanked the driver yet. */
  thanksPendingCount: number;
  thanksPendingMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable pending thanks roster, for example "Alex and Jordan have not thanked yet". */
  thanksPendingLabel: string | null;
  /** True when the viewer can still thank the driver after worksite arrival. */
  suggestThankDriver: boolean;
  /** Prompt copy when suggestThankDriver is true. */
  suggestThankDriverLabel: string | null;
  /** True after the viewer thanks and the Circle has an optional cost-share. */
  suggestCostShareAfterThanks: boolean;
  /** Soft cost-share reminder copy after thanks; not a tip or payment rail. */
  suggestCostShareAfterThanksLabel: string | null;
  /** Circle cost-share agreement text when the after-thanks nudge is active. */
  costShareAgreement: string | null;
  /** Suggested amount in pence when the after-thanks nudge is active. */
  costShareAmountPence: number | null;
  /** Honest disclaimer that settlement stays outside the app. */
  costShareDisclaimer: string | null;
  driverDelayedAt: string | null;
  driverDelayMinutes: number | null;
  driverDelayed: boolean;
  canMarkDriverDelayed: boolean;
  canClearDriverDelayed: boolean;
  /** Which commute leg the delay estimate applies to. */
  driverDelayLeg: 'pickup' | 'worksite' | null;
  /** Human-readable delay line, for example "Running about 10 minutes late". */
  driverDelayLabel: string | null;
  passengerDelayedCount: number;
  passengerDelayedByMe: boolean;
  passengerDelayMinutes: number | null;
  /** Own late-to-pickup label, for example "Running about 10 minutes late to pickup". */
  passengerDelayLabel: string | null;
  /** Circle-wide late-to-pickup summary for the trip card. */
  passengerDelaySummaryLabel: string | null;
  /** First names of colleagues running late to pickup (privacy-safe given names only). */
  passengerDelayedMembers: Array<{
    profileId: string;
    firstName: string;
    delayMinutes: number;
  }>;
  canMarkPassengerDelayed: boolean;
  canClearPassengerDelayed: boolean;
  /** Short note that delay marks clear after the working day. */
  delayWorkingDayNote: string | null;
  /** Members who marked that they cannot make this pickup today. */
  skippedTodayCount: number;
  skippedTodayByMe: boolean;
  canSkipToday: boolean;
  /** Own undo for cannot-make-this-pickup before worksite arrival. */
  canClearSkipToday: boolean;
  /** Short note that skip-today marks clear after the working day. */
  skipWorkingDayNote: string | null;
  /** First names of colleagues who cannot make this pickup (privacy-safe given names only). */
  skippedTodayMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable skip roster, for example "Alex and Jordan cannot make this pickup". */
  skippedTodayLabel: string | null;
  /** Members confirmed travelling who have not boarded yet. */
  expectedAtPickupCount: number;
  expectedAtPickupByMe: boolean;
  /** First names of colleagues still expected (privacy-safe given names only). */
  expectedAtPickupMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable still-expected roster, for example "Alex and Jordan are still expected". */
  expectedAtPickupLabel: string | null;
  /** Members who boarded and have not yet marked arrival at worksite. */
  travellingToWorksiteCount: number;
  travellingToWorksiteByMe: boolean;
  /** First names of colleagues still travelling to worksite (privacy-safe given names only). */
  travellingToWorksiteMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable travelling roster, for example "Alex and Jordan are still travelling to worksite". */
  travellingToWorksiteLabel: string | null;
  /** Peer commute feedback targets after arrival (behavioural tags, not stars). */
  feedbackTargets: Array<{
    profileId: string;
    firstName: string;
    alreadySubmitted: boolean;
    submittedAt?: string | null;
    submittedAgeLabel?: string | null;
    submittedMayBeStale?: boolean;
    suggestRefreshStale?: boolean;
    canClear?: boolean;
    canChangeTags?: boolean;
    tags?: string[];
    tagLabels?: string[];
  }>;
  canLeaveFeedback: boolean;
  /** True when the viewer can clear at least one of their commute feedback rows. */
  canClearFeedback: boolean;
  /** True when the viewer can change tags on at least one submitted feedback row. */
  canChangeFeedback: boolean;
  feedbackTagOptions: Array<{
    id: string;
    label: string;
    warning: boolean;
  }>;
  /** Colleagues still awaiting your peer feedback after worksite arrival. */
  feedbackPendingCount: number;
  feedbackPendingMembers: Array<{
    profileId: string;
    firstName: string;
  }>;
  /** Human-readable pending feedback roster, for example "Alex and Jordan still need your feedback". */
  feedbackPendingLabel: string | null;
  /** When the viewer's active peer feedback expires (start of next UTC day). */
  feedbackExpiresAt: string | null;
  /** Short note that peer feedback tags clear after the working day. */
  feedbackWorkingDayNote: string | null;
  /** Current commute stage from manual signals, not live GPS. */
  progressPhase: TripProgressPhase;
  progressLabel: string;
  /** Distinct last-refreshed copy for the primary progress signal. */
  lastRefreshedLabel: string | null;
  /** Soft stale hint for the primary progress signal, separate from age copy. */
  progressStaleHint: string | null;
  /** True when the viewer can clear the current progress mark because it may be out of date. */
  suggestRefreshStaleSignal: boolean;
  /** Prompt copy when suggestRefreshStaleSignal is true. */
  suggestRefreshStaleSignalLabel: string | null;
  /** True when the viewer can reconfirm a stale passenger readiness mark. */
  suggestRefreshStaleReadiness: boolean;
  /** Prompt copy when suggestRefreshStaleReadiness is true. */
  suggestRefreshStaleReadinessLabel: string | null;
  /** Per-row reconfirm for a stale walking-to-pickup mark. */
  suggestRefreshStaleWalkingToPickup: boolean;
  /** Per-row reconfirm for a stale waiting-at-pickup mark. */
  suggestRefreshStaleWaitingAtPickup: boolean;
  /** Per-row reconfirm for a stale spotted-vehicle mark. */
  suggestRefreshStaleSpottedVehicle: boolean;
  /** Per-row reconfirm for a stale boarded mark. */
  suggestRefreshStaleBoarded: boolean;
  /** True when the viewer can reconfirm a stale driver delay estimate. */
  suggestRefreshStaleDriverDelayed: boolean;
  /** True when the viewer can reconfirm a stale passenger delay estimate. */
  suggestRefreshStalePassengerDelayed: boolean;
  /** Prompt when either delay estimate may be out of date. */
  suggestRefreshStaleDelayLabel: string | null;
  /** True when the viewer can reconfirm a stale skip-today mark. */
  suggestRefreshStaleSkipToday: boolean;
  /** Prompt copy when suggestRefreshStaleSkipToday is true. */
  suggestRefreshStaleSkipTodayLabel: string | null;
  /** True when the viewer can reconfirm a stale pickup acknowledgement. */
  suggestRefreshStaleMeetingPointAck: boolean;
  /** Prompt copy when suggestRefreshStaleMeetingPointAck is true. */
  suggestRefreshStaleMeetingPointAckLabel: string | null;
  /** True when the viewer can reconfirm a stale thank-you mark. */
  suggestRefreshStaleThanks: boolean;
  /** Prompt copy when suggestRefreshStaleThanks is true. */
  suggestRefreshStaleThanksLabel: string | null;
  /** True when the viewer can reconfirm stale commute feedback. */
  suggestRefreshStaleFeedback: boolean;
  /** Prompt copy when suggestRefreshStaleFeedback is true. */
  suggestRefreshStaleFeedbackLabel: string | null;
  progressSteps: TripProgressStep[];
  departureWindow: string;
  departureWindowStartMinutes: number | null;
  departureWindowEndMinutes: number | null;
  plannedWorksiteArrivalMinutes: number | null;
  /** Human-readable planned pickup window, for example "07:10 to 07:25". */
  plannedPickupLabel: string | null;
  /** Human-readable planned worksite arrival, for example "08:30". */
  plannedDestinationLabel: string | null;
  worksiteName: string;
  workplaceName: string;
  worksiteApproxLatitude: number | null;
  worksiteApproxLongitude: number | null;
  driverFirstName: string | null;
  vehicleSummary: string | null;
  vehicleColour: string | null;
  vehicleRegistration: string | null;
  /** Friendly composed vehicle line for pickup recognition. */
  vehicleDisplay: string | null;
  /** Honest copy: planned timetable, not live GPS traffic ETA. */
  timingNote: string;
  /** Plain-text trip summary for clipboard sharing with Circle colleagues. */
  summaryCopy: string;
};

/** Allowed whole-minute presets for a manual running-late estimate. */
export const DRIVER_DELAY_MINUTE_PRESETS = [5, 10, 15, 20, 30] as const;

export function composeDriverDelayLabel(
  minutes: number | null | undefined,
  options?: { leg?: 'pickup' | 'worksite' | null },
): string | null {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return null;
  const rounded = Math.round(minutes);
  if (options?.leg === 'worksite') {
    return `About ${rounded} minutes late to worksite`;
  }
  return `Running about ${rounded} minutes late`;
}

/** Same presets as driver delay; passenger late-to-pickup uses the same whole-minute choices. */
export const PASSENGER_DELAY_MINUTE_PRESETS = DRIVER_DELAY_MINUTE_PRESETS;

export function composePassengerDelayLabel(minutes: number | null | undefined): string | null {
  if (minutes == null || !Number.isFinite(minutes) || minutes <= 0) return null;
  const rounded = Math.round(minutes);
  return `Running about ${rounded} minutes late to pickup`;
}

export function composePassengerDelaySummaryLabel(input: {
  delayedCount: number;
  delayedByMe: boolean;
  myDelayMinutes?: number | null;
  members?: Array<{
    firstName?: string | null;
    delayMinutes?: number | null;
  }> | null;
}): string | null {
  const named = (input.members ?? [])
    .map((member) => {
      const firstName = member.firstName?.trim();
      if (!firstName) return null;
      const minutes = member.delayMinutes != null && Number.isFinite(member.delayMinutes)
        ? Math.round(member.delayMinutes)
        : null;
      return minutes != null && minutes > 0
        ? `${firstName} (~${minutes} min)`
        : firstName;
    })
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(named)];
  const count = Math.max(0, Math.round(input.delayedCount), uniqueNames.length);
  if (count <= 0) return null;
  if (uniqueNames.length > 0) {
    if (uniqueNames.length === 1) {
      return `${uniqueNames[0]} is running late to pickup`;
    }
    if (uniqueNames.length === 2) {
      return `${uniqueNames[0]} and ${uniqueNames[1]} are running late to pickup`;
    }
    const head = uniqueNames.slice(0, -1).join(', ');
    const tail = uniqueNames[uniqueNames.length - 1];
    return `${head} and ${tail} are running late to pickup`;
  }
  if (input.delayedByMe && count === 1) {
    return composePassengerDelayLabel(input.myDelayMinutes)
      ?? 'You are running late to pickup';
  }
  if (input.delayedByMe) {
    return `You and ${count - 1} colleague(s) are running late to pickup`;
  }
  return `${count} colleague(s) running late to pickup`;
}


export function composeSkippedTodayLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  skippedTodayCount?: number | null;
  skippedTodayByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.skippedTodayCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.skippedTodayByMe
      ? (count === 1
        ? 'You cannot make this pickup'
        : `You and ${count - 1} colleague(s) cannot make this pickup`)
      : `${count} member(s) cannot make this pickup`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} cannot make this pickup`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} cannot make this pickup`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} cannot make this pickup`;
}


export function composeMeetingPointAcknowledgedLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  meetingPointAcknowledgedCount?: number | null;
  meetingPointAcknowledgedByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.meetingPointAcknowledgedCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.meetingPointAcknowledgedByMe
      ? (count === 1
        ? 'You acknowledged this pickup'
        : `You and ${count - 1} colleague(s) acknowledged this pickup`)
      : `${count} member(s) acknowledged this pickup`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} acknowledged this pickup`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} acknowledged this pickup`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} acknowledged this pickup`;
}

export function composeWaitingAtPickupLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  waitingAtPickupCount?: number | null;
  waitingAtPickupByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.waitingAtPickupCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.waitingAtPickupByMe
      ? (count === 1
        ? 'You are waiting at pickup'
        : `You and ${count - 1} colleague(s) are waiting at pickup`)
      : `${count} member(s) waiting at pickup`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} is waiting at pickup`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} are waiting at pickup`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} are waiting at pickup`;
}

export function composeSpottedVehicleLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  spottedVehicleCount?: number | null;
  spottedVehicleByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.spottedVehicleCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.spottedVehicleByMe
      ? (count === 1
        ? 'You can see the vehicle'
        : `You and ${count - 1} colleague(s) can see the vehicle`)
      : `${count} member(s) can see the vehicle`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} can see the vehicle`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} can see the vehicle`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} can see the vehicle`;
}


export function composeBoardedLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  boardedCount?: number | null;
  boardedByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.boardedCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.boardedByMe
      ? (count === 1
        ? 'You have boarded'
        : `You and ${count - 1} colleague(s) have boarded`)
      : `${count} member(s) boarded`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} has boarded`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} have boarded`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} have boarded`;
}

/** True when at least one boarded traveller exists and every boarded traveller has marked worksite arrival. */
export function areAllBoardedArrivedAtWorksite(
  attendances: Array<{
    boardedAt?: Date | string | null;
    passengerArrivedAtWorksiteAt?: Date | string | null;
    status?: string | null;
  }>,
): boolean {
  const boarded = attendances.filter(
    (row) => Boolean(row.boardedAt) && row.status !== 'notTravelling',
  );
  return (
    boarded.length > 0
    && boarded.every((row) => Boolean(row.passengerArrivedAtWorksiteAt))
  );
}

/**
 * True when every confirmed travelling passenger (excluding the driver) has boarded.
 * Manual signals only; not live GPS or seat sensors.
 */
export function areAllTravellingPassengersBoarded(input: {
  driverProfileId?: string | null;
  attendances: Array<{
    profileId?: string | null;
    boardedAt?: Date | string | null;
    status?: string | null;
  }>;
}): boolean {
  const driverId = input.driverProfileId?.trim() || null;
  const expected = input.attendances.filter((row) => {
    if (!row.profileId || row.status === 'notTravelling') return false;
    if (driverId && row.profileId === driverId) return false;
    return row.status === 'travelling' || Boolean(row.boardedAt);
  });
  return (
    expected.length > 0
    && expected.every((row) => Boolean(row.boardedAt))
  );
}

/**
 * True when at least one eligible passenger exists and every eligible passenger has thanked the driver.
 * Eligible passengers are active non-driver members who have not skipped today.
 */
export function areAllEligiblePassengersThanked(input: {
  driverProfileId?: string | null;
  memberships?: Array<{
    profileId: string;
    paused?: boolean | null;
  }> | null;
  attendances?: Array<{
    profileId: string;
    status?: string | null;
    thankedDriverAt?: Date | string | null;
  }> | null;
  driverArrivedAtWorksiteAt?: Date | string | null;
  /** When set, thank-you marks past the UTC working day do not count. */
  now?: Date | string | null;
}): boolean {
  if (!input.driverArrivedAtWorksiteAt) return false;
  const now = input.now == null
    ? new Date()
    : input.now instanceof Date
      ? input.now
      : new Date(input.now);
  const driverId = input.driverProfileId ?? null;
  const statusByProfileId = new Map(
    (input.attendances ?? []).map((row) => [row.profileId, row.status ?? null]),
  );
  const thankedByProfileId = new Map(
    (input.attendances ?? []).map((row) => [
      row.profileId,
      Boolean(row.thankedDriverAt) && !isPastWorkingDay(row.thankedDriverAt, now),
    ]),
  );
  const eligible = (input.memberships ?? []).filter((member) => {
    if (member.paused) return false;
    if (driverId && member.profileId === driverId) return false;
    return statusByProfileId.get(member.profileId) !== 'notTravelling';
  });
  return (
    eligible.length > 0
    && eligible.every((member) => thankedByProfileId.get(member.profileId) === true)
  );
}

export function composeThanksLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  thanksCount?: number | null;
  thankedByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(Math.round(input.thanksCount ?? 0), uniqueNames.length);
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.thankedByMe
      ? (count === 1
        ? 'You thanked the driver'
        : `You and ${count - 1} colleague(s) thanked the driver`)
      : `${count} colleague(s) thanked the driver`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} thanked the driver`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} thanked the driver`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} thanked the driver`;
}

export function composeFeedbackPendingLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  feedbackPendingCount?: number | null;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.feedbackPendingCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return count === 1
      ? '1 colleague still needs your feedback'
      : `${count} colleagues still need your feedback`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} still needs your feedback`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} still need your feedback`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} still need your feedback`;
}

/** Soft threshold before a manual trip signal is treated as possibly out of date. */
export const SIGNAL_STALE_AFTER_MINUTES = 20;
/** Shorter soft threshold for looking / last-call / ready-to-board micro-signals. */
export const SIGNAL_STALE_MICRO_MINUTES = 10;
/** Soft threshold for walking / waiting / spotted passenger readiness. */
export const SIGNAL_STALE_READINESS_MINUTES = 15;
/** Longer soft threshold for boarded and worksite-arrival marks. */
export const SIGNAL_STALE_ARRIVAL_MINUTES = 30;

export type ComposeSignalAgeOptions = {
  /** When true, ages at or past the soft threshold append a stale warning. */
  warnIfStale?: boolean;
  /** Override soft threshold in minutes. Defaults to SIGNAL_STALE_AFTER_MINUTES. */
  staleAfterMinutes?: number;
};

/** Relative age for a manual trip signal timestamp. Not live GPS freshness. */
export function composeSignalAgeLabel(
  at: Date | string | null | undefined,
  now: Date = new Date(),
  options?: ComposeSignalAgeOptions,
): string | null {
  if (at == null) return null;
  const then = typeof at === 'string' ? new Date(at) : at;
  if (Number.isNaN(then.getTime())) return null;
  const mins = Math.max(0, Math.round((now.getTime() - then.getTime()) / 60_000));
  let label: string;
  if (mins < 1) label = 'just now';
  else if (mins === 1) label = 'about 1 minute ago';
  else if (mins < 60) label = `about ${mins} minutes ago`;
  else {
    const hours = Math.round(mins / 60);
    if (hours === 1) label = 'about 1 hour ago';
    else if (hours < 24) label = `about ${hours} hours ago`;
    else label = 'earlier today';
  }
  if (options?.warnIfStale) {
    const threshold = options.staleAfterMinutes ?? SIGNAL_STALE_AFTER_MINUTES;
    if (mins >= threshold) {
      return `${label} · may be out of date`;
    }
  }
  return label;
}

/** Soft stale hint for a manual trip signal. Separate from the age label copy. */
export function composeSignalStaleHint(
  at: Date | string | null | undefined,
  now: Date = new Date(),
  options?: Omit<ComposeSignalAgeOptions, 'warnIfStale'> & { warnIfStale?: boolean },
): string | null {
  if (!options?.warnIfStale) return null;
  if (at == null) return null;
  const then = typeof at === 'string' ? new Date(at) : at;
  if (Number.isNaN(then.getTime())) return null;
  const mins = Math.max(0, Math.round((now.getTime() - then.getTime()) / 60_000));
  const threshold = options.staleAfterMinutes ?? SIGNAL_STALE_AFTER_MINUTES;
  if (mins < threshold) return null;
  return 'may be out of date';
}

/** Distinct last-refreshed copy for the primary progress signal. Not live GPS. */
export function composeSignalLastRefreshedLabel(
  at: Date | string | null | undefined,
  now: Date = new Date(),
): string | null {
  const age = composeSignalAgeLabel(at, now);
  if (age == null) return null;
  return `Last refreshed ${age}`;
}

export function composeThanksPendingLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  thanksPendingCount?: number | null;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.thanksPendingCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return count === 1
      ? '1 colleague has not thanked the driver yet'
      : `${count} colleagues have not thanked the driver yet`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} has not thanked the driver yet`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} have not thanked the driver yet`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} have not thanked the driver yet`;
}

export function composePassengerArrivedAtWorksiteLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  passengerArrivedAtWorksiteCount?: number | null;
  passengerArrivedAtWorksiteByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.passengerArrivedAtWorksiteCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.passengerArrivedAtWorksiteByMe
      ? (count === 1
        ? 'You have arrived at worksite'
        : `You and ${count - 1} colleague(s) have arrived at worksite`)
      : `${count} member(s) arrived at worksite`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} has arrived at worksite`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} have arrived at worksite`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} have arrived at worksite`;
}


export function composeWalkingToPickupLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  walkingToPickupCount?: number | null;
  walkingToPickupByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.walkingToPickupCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.walkingToPickupByMe
      ? (count === 1
        ? 'You are on the way to pickup'
        : `You and ${count - 1} colleague(s) are on the way to pickup`)
      : `${count} member(s) on the way to pickup`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} is on the way to pickup`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} are on the way to pickup`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} are on the way to pickup`;
}

export function composeExpectedAtPickupLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  expectedAtPickupCount?: number | null;
  expectedAtPickupByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.expectedAtPickupCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.expectedAtPickupByMe
      ? (count === 1
        ? 'You are still expected'
        : `You and ${count - 1} colleague(s) are still expected`)
      : `${count} member(s) still expected`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} is still expected`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} are still expected`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} are still expected`;
}

export function composeTravellingToWorksiteLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  travellingToWorksiteCount?: number | null;
  travellingToWorksiteByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.travellingToWorksiteCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.travellingToWorksiteByMe
      ? (count === 1
        ? 'You are still travelling to worksite'
        : `You and ${count - 1} colleague(s) are still travelling to worksite`)
      : `${count} member(s) still travelling to worksite`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} is still travelling to worksite`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} are still travelling to worksite`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} are still travelling to worksite`;
}

export function composeConfirmedTravellingLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  confirmedCount?: number | null;
  confirmedByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.confirmedCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.confirmedByMe
      ? (count === 1
        ? 'You are confirmed for this journey'
        : `You and ${count - 1} colleague(s) are confirmed for this journey`)
      : `${count} member(s) confirmed for this journey`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} is confirmed for this journey`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} are confirmed for this journey`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} are confirmed for this journey`;
}

export function composeAwaitingConfirmationLabel(input: {
  members?: Array<{ firstName?: string | null }> | null;
  awaitingConfirmationCount?: number | null;
  awaitingConfirmationByMe?: boolean;
}): string | null {
  const names = (input.members ?? [])
    .map((member) => member.firstName?.trim())
    .filter((name): name is string => Boolean(name));
  const uniqueNames = [...new Set(names)];
  const count = Math.max(
    Math.round(input.awaitingConfirmationCount ?? 0),
    uniqueNames.length,
  );
  if (count <= 0) return null;
  if (uniqueNames.length === 0) {
    return input.awaitingConfirmationByMe
      ? (count === 1
        ? 'You have not confirmed yet'
        : `You and ${count - 1} colleague(s) have not confirmed yet`)
      : `${count} member(s) have not confirmed yet`;
  }
  if (uniqueNames.length === 1) {
    return `${uniqueNames[0]} has not confirmed yet`;
  }
  if (uniqueNames.length === 2) {
    return `${uniqueNames[0]} and ${uniqueNames[1]} have not confirmed yet`;
  }
  const head = uniqueNames.slice(0, -1).join(', ');
  const tail = uniqueNames[uniqueNames.length - 1];
  return `${head} and ${tail} have not confirmed yet`;
}

export function composeTripSummaryCopy(input: {
  workplaceName?: string | null;
  worksiteName?: string | null;
  meetingPointLabel?: string | null;
  pickupRecognitionNote?: string | null;
  plannedPickupLabel?: string | null;
  plannedDestinationLabel?: string | null;
  vehicleDisplay?: string | null;
  driverFirstName?: string | null;
  driverDelayLabel?: string | null;
  passengerDelaySummaryLabel?: string | null;
  progressLabel?: string | null;
  seatFillLabel?: string | null;
  confirmedLabel?: string | null;
  awaitingConfirmationLabel?: string | null;
  skippedTodayLabel?: string | null;
  expectedAtPickupLabel?: string | null;
  travellingToWorksiteLabel?: string | null;
  meetingPointAcknowledgedLabel?: string | null;
  waitingAtPickupLabel?: string | null;
  suggestMarkWaitingAtPickupLabel?: string | null;
  spottedVehicleLabel?: string | null;
  boardedLabel?: string | null;
  suggestMarkBoardedLabel?: string | null;
  allTravellingBoardedLabel?: string | null;
  suggestMarkJourneyUnderwayLabel?: string | null;
  passengerArrivedAtWorksiteLabel?: string | null;
  allBoardedArrivedAtWorksiteLabel?: string | null;
  suggestLeaveFeedbackLabel?: string | null;
  suggestMarkJourneyCompleteLabel?: string | null;
  suggestThankDriverLabel?: string | null;
  suggestCostShareAfterThanksLabel?: string | null;
  feedbackPendingLabel?: string | null;
  journeyCompleted?: boolean;
  completedTripDeepLink?: string | null;
  pickupMapsUrl?: string | null;
  worksiteMapsUrl?: string | null;
  thanksLabel?: string | null;
  allEligibleThankedLabel?: string | null;
  thanksPendingLabel?: string | null;
  walkingToPickupLabel?: string | null;
}): string {
  const lines = [
    'Coleggo journey summary',
    input.journeyCompleted
      ? 'Status: Commute marked complete'
      : null,
    input.journeyCompleted && input.completedTripDeepLink?.trim()
      ? `Open in Coleggo: ${input.completedTripDeepLink.trim()}`
      : null,
    input.thanksLabel?.trim()
      ? `Thanks: ${input.thanksLabel.trim()}`
      : null,
    input.allEligibleThankedLabel?.trim()
      ? `Thanks check: ${input.allEligibleThankedLabel.trim()}`
      : null,
    input.thanksPendingLabel?.trim()
      ? `Pending thanks: ${input.thanksPendingLabel.trim()}`
      : null,
    input.workplaceName?.trim() ? `Workplace: ${input.workplaceName.trim()}` : null,
    input.worksiteName?.trim() ? `Worksite: ${input.worksiteName.trim()}` : null,
    input.worksiteMapsUrl?.trim()
      ? `Worksite map: ${input.worksiteMapsUrl.trim()}`
      : null,
    input.meetingPointLabel?.trim()
      ? `Agreed pickup: ${input.meetingPointLabel.trim()}`
      : null,
    input.pickupMapsUrl?.trim()
      ? `Pickup map: ${input.pickupMapsUrl.trim()}`
      : null,
    input.pickupRecognitionNote?.trim()
      ? `Pickup tip: ${input.pickupRecognitionNote.trim()}`
      : null,
    input.meetingPointAcknowledgedLabel?.trim()
      ? `Acknowledged: ${input.meetingPointAcknowledgedLabel.trim()}`
      : null,
    input.plannedPickupLabel?.trim()
      ? `Planned pickup: ${input.plannedPickupLabel.trim()}`
      : null,
    input.plannedDestinationLabel?.trim()
      ? `Planned worksite arrival: ${input.plannedDestinationLabel.trim()}`
      : null,
    input.vehicleDisplay?.trim()
      ? `Vehicle: ${input.vehicleDisplay.trim()}`
      : null,
    input.driverFirstName?.trim()
      ? `Driver: ${input.driverFirstName.trim()}`
      : null,
    input.seatFillLabel?.trim() ? `Seats: ${input.seatFillLabel.trim()}` : null,
    input.confirmedLabel?.trim()
      ? `Confirmed: ${input.confirmedLabel.trim()}`
      : null,
    input.awaitingConfirmationLabel?.trim()
      ? `Awaiting confirmation: ${input.awaitingConfirmationLabel.trim()}`
      : null,
    input.skippedTodayLabel?.trim()
      ? `Skipped: ${input.skippedTodayLabel.trim()}`
      : null,
    input.expectedAtPickupLabel?.trim()
      ? `Still expected: ${input.expectedAtPickupLabel.trim()}`
      : null,
    input.travellingToWorksiteLabel?.trim()
      ? `Still travelling: ${input.travellingToWorksiteLabel.trim()}`
      : null,
    input.waitingAtPickupLabel?.trim()
      ? `Waiting: ${input.waitingAtPickupLabel.trim()}`
      : null,
    input.suggestMarkWaitingAtPickupLabel?.trim()
      ? `Wait at pickup: ${input.suggestMarkWaitingAtPickupLabel.trim()}`
      : null,
    input.spottedVehicleLabel?.trim()
      ? `Spotted vehicle: ${input.spottedVehicleLabel.trim()}`
      : null,
    input.boardedLabel?.trim()
      ? `Boarded: ${input.boardedLabel.trim()}`
      : null,
    input.suggestMarkBoardedLabel?.trim()
      ? `Board now: ${input.suggestMarkBoardedLabel.trim()}`
      : null,
    input.allTravellingBoardedLabel?.trim()
      ? `Boarded check: ${input.allTravellingBoardedLabel.trim()}`
      : null,
    input.suggestMarkJourneyUnderwayLabel?.trim()
      ? `Underway: ${input.suggestMarkJourneyUnderwayLabel.trim()}`
      : null,
    input.passengerArrivedAtWorksiteLabel?.trim()
      ? `At worksite: ${input.passengerArrivedAtWorksiteLabel.trim()}`
      : null,
    input.allBoardedArrivedAtWorksiteLabel?.trim()
      ? `Worksite check: ${input.allBoardedArrivedAtWorksiteLabel.trim()}`
      : null,
    input.feedbackPendingLabel?.trim()
      ? `Pending feedback: ${input.feedbackPendingLabel.trim()}`
      : null,
    input.suggestLeaveFeedbackLabel?.trim()
      ? `Feedback: ${input.suggestLeaveFeedbackLabel.trim()}`
      : null,
    input.suggestThankDriverLabel?.trim()
      ? `Thank-you: ${input.suggestThankDriverLabel.trim()}`
      : null,
    input.suggestCostShareAfterThanksLabel?.trim()
      ? `Cost-share: ${input.suggestCostShareAfterThanksLabel.trim()}`
      : null,
    input.suggestMarkJourneyCompleteLabel?.trim()
      ? `Complete: ${input.suggestMarkJourneyCompleteLabel.trim()}`
      : null,
    input.walkingToPickupLabel?.trim()
      ? `On the way: ${input.walkingToPickupLabel.trim()}`
      : null,
    input.progressLabel?.trim() ? `Progress: ${input.progressLabel.trim()}` : null,
    input.driverDelayLabel?.trim()
      ? `Delay: ${input.driverDelayLabel.trim()}`
      : null,
    input.passengerDelaySummaryLabel?.trim()
      ? `Late to pickup: ${input.passengerDelaySummaryLabel.trim()}`
      : null,
    'Times are the Circle plan, not live traffic ETA.',
    input.pickupMapsUrl?.trim() || input.worksiteMapsUrl?.trim()
      ? 'Map links are public landmarks, not live GPS.'
      : null,
  ].filter((line): line is string => Boolean(line));
  return lines.join('\n');
}

export function composeSeatFillLabel(input: {
  seatCapacity?: number | null;
  confirmedCount?: number | null;
  boardedCount?: number | null;
  travellingToWorksiteCount?: number | null;
  passengerArrivedAtWorksiteCount?: number | null;
}): string | null {
  const seats =
    input.seatCapacity != null && Number.isFinite(input.seatCapacity) && input.seatCapacity > 0
      ? Math.round(input.seatCapacity)
      : null;
  const confirmed =
    input.confirmedCount != null && Number.isFinite(input.confirmedCount)
      ? Math.max(0, Math.round(input.confirmedCount))
      : 0;
  const boarded =
    input.boardedCount != null && Number.isFinite(input.boardedCount)
      ? Math.max(0, Math.round(input.boardedCount))
      : 0;
  const travelling =
    input.travellingToWorksiteCount != null
    && Number.isFinite(input.travellingToWorksiteCount)
      ? Math.max(0, Math.round(input.travellingToWorksiteCount))
      : 0;
  const atWorksite =
    input.passengerArrivedAtWorksiteCount != null
    && Number.isFinite(input.passengerArrivedAtWorksiteCount)
      ? Math.max(0, Math.round(input.passengerArrivedAtWorksiteCount))
      : 0;
  if (
    seats == null
    && confirmed === 0
    && boarded === 0
    && travelling === 0
    && atWorksite === 0
  ) {
    return null;
  }
  const travellingSuffix = travelling > 0 ? ` · ${travelling} still travelling` : '';
  const worksiteSuffix = atWorksite > 0 ? ` · ${atWorksite} at worksite` : '';
  const destinationSuffix = `${travellingSuffix}${worksiteSuffix}`;
  if (seats != null && boarded > 0) {
    return `${confirmed} of ${seats} seats confirmed · ${boarded} boarded${destinationSuffix}`;
  }
  if (seats != null && (travelling > 0 || atWorksite > 0)) {
    return `${confirmed} of ${seats} seats confirmed${destinationSuffix}`;
  }
  if (seats != null) {
    return `${confirmed} of ${seats} seats confirmed`;
  }
  if (boarded > 0) {
    return `${confirmed} confirmed · ${boarded} boarded${destinationSuffix}`;
  }
  if (travelling > 0 || atWorksite > 0) {
    return `${confirmed} confirmed${destinationSuffix}`;
  }
  return `${confirmed} confirmed`;
}

export function composeVehicleDisplay(input: {
  vehicleSummary?: string | null;
  vehicleColour?: string | null;
  vehicleRegistration?: string | null;
}): string | null {
  const summary = input.vehicleSummary?.trim() || '';
  const colour = input.vehicleColour?.trim() || '';
  const registration = input.vehicleRegistration?.trim().toUpperCase() || '';
  const body = [colour, summary].filter(Boolean).join(' ').trim();
  if (body && registration) return `${body} · ${registration}`;
  if (body) return body;
  if (registration) return registration;
  return null;
}

export function formatClockMinutes(minutes: number): string {
  const wrapped = ((minutes % (24 * 60)) + (24 * 60)) % (24 * 60);
  const hours = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function composePlannedPickupLabel(
  startMinutes: number | null,
  endMinutes: number | null,
): string | null {
  if (startMinutes == null || endMinutes == null) return null;
  return `${formatClockMinutes(startMinutes)} to ${formatClockMinutes(endMinutes)}`;
}

export function composePlannedDestinationLabel(
  arrivalMinutes: number | null,
): string | null {
  if (arrivalMinutes == null) return null;
  return formatClockMinutes(arrivalMinutes);
}

function buildProgress(input: {
  enRoute: boolean;
  arrivedPickup: boolean;
  boarded: boolean;
  underway: boolean;
  passengersAtWorksite: boolean;
  arrivedWorksite: boolean;
  journeyCompleted?: boolean;
}): {
  progressPhase: TripProgressPhase;
  progressLabel: string;
  progressSteps: TripProgressStep[];
} {
  let progressPhase: TripProgressPhase = 'planned';
  if (input.journeyCompleted) progressPhase = 'completed';
  else if (input.arrivedWorksite) progressPhase = 'arrived_at_worksite';
  else if (input.passengersAtWorksite) progressPhase = 'passengers_at_worksite';
  else if (input.underway) progressPhase = 'commute_underway';
  else if (input.boarded) progressPhase = 'passengers_boarded';
  else if (input.arrivedPickup) progressPhase = 'driver_at_pickup';
  else if (input.enRoute) progressPhase = 'driver_en_route_to_pickup';

  const labels: Record<TripProgressPhase, string> = {
    planned: 'Planned commute',
    driver_en_route_to_pickup: 'Driver heading to pickup',
    driver_at_pickup: 'Driver at pickup',
    passengers_boarded: 'Colleagues boarded',
    commute_underway: 'Commute underway to worksite',
    passengers_at_worksite: 'Colleagues arrived at worksite',
    arrived_at_worksite: 'Arrived at worksite',
    completed: 'Commute complete',
  };

  const order: TripProgressPhase[] = [
    'planned',
    'driver_en_route_to_pickup',
    'driver_at_pickup',
    'passengers_boarded',
    'commute_underway',
    'passengers_at_worksite',
    'arrived_at_worksite',
    'completed',
  ];
  const currentIndex = order.indexOf(progressPhase);
  const progressSteps = order.map((id, index) => ({
    id,
    label: labels[id],
    done:
      index < currentIndex
      || (progressPhase === 'arrived_at_worksite' && id === 'arrived_at_worksite')
      || (progressPhase === 'completed' && (id === 'arrived_at_worksite' || id === 'completed')),
    current: id === progressPhase,
  }));

  return {
    progressPhase,
    progressLabel: labels[progressPhase],
    progressSteps,
  };
}

export function buildJourneyTripCard(input: {
  journeyId?: string | null;
  departureWindow: string;
  meetingPointLabel: string | null | undefined;
  pickupRecognitionNote?: string | null;
  meetingPlaceId?: string | null;
  meetingPlaceApproxLatitude?: number | null;
  meetingPlaceApproxLongitude?: number | null;
  worksiteName: string;
  workplaceName: string;
  worksiteApproxLatitude?: number | null;
  worksiteApproxLongitude?: number | null;
  driverFirstName?: string | null;
  vehicleSummary?: string | null;
  vehicleColour?: string | null;
  vehicleRegistration?: string | null;
  plannedWorksiteArrivalMinutes?: number | null;
  meetingPointAcknowledgedCount?: number;
  meetingPointAcknowledgedByMe?: boolean;
  meetingPointAcknowledgedAt?: Date | string | null;
  canClearMeetingPointAcknowledged?: boolean;
  meetingPointAcknowledgedMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  waitingAtPickupCount?: number;
  waitingAtPickupByMe?: boolean;
  waitingAtPickupAt?: Date | string | null;
  canMarkWaitingAtPickup?: boolean;
  canClearWaitingAtPickup?: boolean;
  waitingAtPickupMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  spottedVehicleCount?: number;
  spottedVehicleByMe?: boolean;
  spottedVehicleAt?: Date | string | null;
  canMarkSpottedVehicle?: boolean;
  canClearSpottedVehicle?: boolean;
  spottedVehicleMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  walkingToPickupCount?: number;
  walkingToPickupByMe?: boolean;
  walkingToPickupAt?: Date | string | null;
  canMarkWalkingToPickup?: boolean;
  canClearWalkingToPickup?: boolean;
  walkingToPickupMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  boardedCount?: number;
  boardedByMe?: boolean;
  boardedAt?: Date | string | null;
  canMarkBoarded?: boolean;
  canClearBoarded?: boolean;
  boardedMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  passengerArrivedAtWorksiteCount?: number;
  passengerArrivedAtWorksiteByMe?: boolean;
  passengerArrivedAtWorksiteAt?: Date | string | null;
  canMarkPassengerArrivedAtWorksite?: boolean;
  canClearPassengerArrivedAtWorksite?: boolean;
  passengerArrivedAtWorksiteMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  seatCapacity?: number | null;
  confirmedCount?: number | null;
  confirmedByMe?: boolean;
  confirmedMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  awaitingConfirmationCount?: number;
  awaitingConfirmationByMe?: boolean;
  awaitingConfirmationMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  driverDepartedForPickupAt?: Date | string | null;
  driverArrivedAtPickupAt?: Date | string | null;
  driverLookingAtPickupAt?: Date | string | null;
  driverLastCallAt?: Date | string | null;
  driverReadyToBoardAt?: Date | string | null;
  driverUnderwayToWorksiteAt?: Date | string | null;
  driverArrivedAtWorksiteAt?: Date | string | null;
  driverDelayedAt?: Date | string | null;
  driverDelayMinutes?: number | null;
  canMarkDriverEnRoute?: boolean;
  canClearDriverEnRoute?: boolean;
  canMarkDriverArrived?: boolean;
  canClearDriverArrived?: boolean;
  canMarkDriverLooking?: boolean;
  canClearDriverLooking?: boolean;
  canMarkDriverLastCall?: boolean;
  canClearDriverLastCall?: boolean;
  canMarkDriverReadyToBoard?: boolean;
  canClearDriverReadyToBoard?: boolean;
  canMarkJourneyUnderway?: boolean;
  canClearJourneyUnderway?: boolean;
  allTravellingBoarded?: boolean;
  canMarkArrivedAtWorksite?: boolean;
  canClearArrivedAtWorksite?: boolean;
  journeyCompleted?: boolean;
  driverMarkedCompleteAt?: Date | string | null;
  canMarkJourneyComplete?: boolean;
  canClearJourneyComplete?: boolean;
  journeyCompleteExpiresAt?: Date | string | null;
  journeyCompleteWorkingDayNote?: string | null;
  thanksCount?: number;
  thankedByMe?: boolean;
  thankedDriverAt?: Date | string | null;
  canThankDriver?: boolean;
  canClearThanks?: boolean;
  thanksExpiresAt?: Date | string | null;
  thanksWorkingDayNote?: string | null;
  costShareAgreement?: string | null;
  costShareAmountPence?: number | null;
  allEligibleThanked?: boolean;
  thanksMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  thanksPendingMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  canMarkDriverDelayed?: boolean;
  canClearDriverDelayed?: boolean;
  passengerDelayedCount?: number;
  passengerDelayedByMe?: boolean;
  passengerDelayedAt?: Date | string | null;
  passengerDelayMinutes?: number | null;
  passengerDelayedMembers?: Array<{
    profileId: string;
    firstName: string;
    delayMinutes: number;
  }>;
  canMarkPassengerDelayed?: boolean;
  canClearPassengerDelayed?: boolean;
  delayWorkingDayNote?: string | null;
  skippedTodayCount?: number;
  skippedTodayByMe?: boolean;
  skippedTodayAt?: Date | string | null;
  canSkipToday?: boolean;
  canClearSkipToday?: boolean;
  skipWorkingDayNote?: string | null;
  skippedTodayMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  expectedAtPickupCount?: number;
  expectedAtPickupByMe?: boolean;
  expectedAtPickupMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  travellingToWorksiteCount?: number;
  travellingToWorksiteByMe?: boolean;
  travellingToWorksiteMembers?: Array<{
    profileId: string;
    firstName: string;
  }>;
  feedbackTargets?: Array<{
    profileId: string;
    firstName?: string | null;
    alreadySubmitted: boolean;
    submittedAt?: string | Date | null;
    submittedAgeLabel?: string | null;
    submittedMayBeStale?: boolean;
    suggestRefreshStale?: boolean;
    canClear?: boolean;
    canChangeTags?: boolean;
    tags?: string[] | null;
    tagLabels?: string[] | null;
  }>;
  /** When the viewer last submitted commute feedback for this journey, if known. */
  feedbackSubmittedAt?: Date | string | null;
  /** When that feedback expires (start of next UTC day). */
  feedbackExpiresAt?: Date | string | null;
  /** Short note that peer feedback tags clear after the working day. */
  feedbackWorkingDayNote?: string | null;
  canLeaveFeedback?: boolean;
  canClearFeedback?: boolean;
  canChangeFeedback?: boolean;
  feedbackTagOptions?: Array<{
    id: string;
    label: string;
    warning: boolean;
  }>;
  /** Clock used for relative signal ages; defaults to now. */
  now?: Date | string | null;
}): JourneyTripCard {
  const window = parseDepartureWindow(input.departureWindow);
  const arrival = input.plannedWorksiteArrivalMinutes ?? null;
  const hasMappedLandmark =
    Boolean(input.meetingPlaceId)
    && input.meetingPlaceApproxLatitude != null
    && input.meetingPlaceApproxLongitude != null;
  const hasMappedWorksite =
    input.worksiteApproxLatitude != null
    && input.worksiteApproxLongitude != null;
  const arrivedWorksiteAt = input.driverArrivedAtWorksiteAt
    ? new Date(input.driverArrivedAtWorksiteAt).toISOString()
    : null;
  const underwayAt = input.driverUnderwayToWorksiteAt
    ? new Date(input.driverUnderwayToWorksiteAt).toISOString()
    : null;
  const arrivedAt = input.driverArrivedAtPickupAt
    ? new Date(input.driverArrivedAtPickupAt).toISOString()
    : null;
  const lookingAt = input.driverLookingAtPickupAt
    ? new Date(input.driverLookingAtPickupAt).toISOString()
    : null;
  const lastCallAt = input.driverLastCallAt
    ? new Date(input.driverLastCallAt).toISOString()
    : null;
  const readyToBoardAt = input.driverReadyToBoardAt
    ? new Date(input.driverReadyToBoardAt).toISOString()
    : null;
  const departedAt = input.driverDepartedForPickupAt
    ? new Date(input.driverDepartedForPickupAt).toISOString()
    : null;
  const delayedAt = input.driverDelayedAt
    ? new Date(input.driverDelayedAt).toISOString()
    : null;
  const delayMinutes =
    input.driverDelayMinutes != null && Number.isFinite(input.driverDelayMinutes)
      ? Math.round(input.driverDelayMinutes)
      : null;
  const driverDelayed = Boolean(delayedAt) && delayMinutes != null && delayMinutes > 0;
  const driverDelayLeg: 'pickup' | 'worksite' | null = !driverDelayed
    ? null
    : (underwayAt && !arrivedWorksiteAt ? 'worksite' : 'pickup');
  const driverDelayLabel = driverDelayed
    ? composeDriverDelayLabel(delayMinutes, { leg: driverDelayLeg })
    : null;
  const passengerDelayedCount = Math.max(0, Math.round(input.passengerDelayedCount ?? 0));
  const passengerDelayedByMe = Boolean(input.passengerDelayedByMe);
  const passengerDelayMinutes =
    input.passengerDelayMinutes != null && Number.isFinite(input.passengerDelayMinutes)
      ? Math.round(input.passengerDelayMinutes)
      : null;
  const passengerDelayLabel = passengerDelayedByMe
    ? composePassengerDelayLabel(passengerDelayMinutes)
    : null;
  const passengerDelayedMembers = (input.passengerDelayedMembers ?? [])
    .map((member) => ({
      profileId: member.profileId,
      firstName: member.firstName?.trim() || 'Colleague',
      delayMinutes: Math.max(0, Math.round(member.delayMinutes ?? 0)),
    }))
    .filter((member) => Boolean(member.profileId) && member.delayMinutes > 0);
  const passengerDelaySummaryLabel = composePassengerDelaySummaryLabel({
    delayedCount: passengerDelayedCount,
    delayedByMe: passengerDelayedByMe,
    myDelayMinutes: passengerDelayMinutes,
    members: passengerDelayedMembers,
  });
  const arrivedWorksite = Boolean(arrivedWorksiteAt);
  const journeyCompleted = Boolean(input.journeyCompleted);
  const journeyCompletedAt = journeyCompleted && input.driverMarkedCompleteAt
    ? new Date(input.driverMarkedCompleteAt).toISOString()
    : null;
  const passengerArrivedCount = Math.max(
    0,
    Math.round(input.passengerArrivedAtWorksiteCount ?? 0),
  );
  const travellingCount = Math.max(
    0,
    Math.round(input.travellingToWorksiteCount ?? 0),
  );
  const allBoardedArrivedAtWorksite =
    passengerArrivedCount > 0
    && travellingCount === 0
    && !arrivedWorksite
    && !journeyCompleted;
  const allBoardedArrivedAtWorksiteLabel = allBoardedArrivedAtWorksite
    ? 'All boarded colleagues have marked arrival at worksite'
    : null;
  const canMarkArrivedAtWorksite =
    Boolean(input.canMarkArrivedAtWorksite) && !arrivedWorksite && !journeyCompleted;
  const suggestMarkArrivedAtWorksite =
    allBoardedArrivedAtWorksite && canMarkArrivedAtWorksite;
  const suggestMarkArrivedAtWorksiteLabel = suggestMarkArrivedAtWorksite
    ? 'Colleagues have marked arrival. Confirm arrived at worksite when ready.'
    : null;
  const canMarkJourneyUnderway =
    Boolean(input.canMarkJourneyUnderway) && !underwayAt && !arrivedWorksite;
  const allTravellingBoarded =
    Boolean(input.allTravellingBoarded)
    && !underwayAt
    && !arrivedWorksite
    && !journeyCompleted;
  const allTravellingBoardedLabel = allTravellingBoarded
    ? 'All travelling colleagues have boarded'
    : null;
  const suggestMarkJourneyUnderway =
    allTravellingBoarded && canMarkJourneyUnderway;
  const suggestMarkJourneyUnderwayLabel = suggestMarkJourneyUnderway
    ? 'All travelling colleagues have boarded. Mark commute underway when ready.'
    : null;
  const feedbackPendingMembers = (input.feedbackTargets ?? [])
    .filter((target) => !target.alreadySubmitted)
    .map((target) => ({
      profileId: target.profileId,
      firstName: target.firstName?.trim() || 'Colleague',
    }))
    .filter((member) => Boolean(member.profileId));
  const feedbackPendingCount = feedbackPendingMembers.length;
  const canMarkJourneyComplete =
    Boolean(input.canMarkJourneyComplete)
    && arrivedWorksite
    && !journeyCompleted;
  const canClearJourneyComplete =
    Boolean(input.canClearJourneyComplete) && journeyCompleted;
  const suggestMarkJourneyComplete = canMarkJourneyComplete;
  const suggestMarkJourneyCompleteLabel = suggestMarkJourneyComplete
    ? (feedbackPendingCount === 0
      ? (Boolean(input.allEligibleThanked)
        ? 'Every eligible colleague has thanked you. Mark this commute complete when ready.'
        : 'Peer feedback is up to date. Mark this commute complete when ready.')
      : 'You still have pending peer feedback. Mark this commute complete when ready.')
    : null;
  const suggestCopyTripSummary = journeyCompleted;
  const suggestCopyTripSummaryLabel = suggestCopyTripSummary
    ? 'Share this completed trip summary to send the Circle plan outside the app.'
    : null;
  const thanksCount = Math.max(0, Math.round(input.thanksCount ?? 0));
  const thankedByMe = Boolean(input.thankedByMe);
  const canThankDriver =
    Boolean(input.canThankDriver)
    && arrivedWorksite
    && !thankedByMe;
  const canClearThanks = Boolean(input.canClearThanks) && thankedByMe;
  const thanksMembers = (input.thanksMembers ?? [])
    .map((member) => ({
      profileId: member.profileId,
      firstName: member.firstName?.trim() || 'Colleague',
    }))
    .filter((member) => Boolean(member.profileId));
  const thanksLabel = composeThanksLabel({
    members: thanksMembers,
    thanksCount,
    thankedByMe,
  });
  const allEligibleThanked =
    Boolean(input.allEligibleThanked) && arrivedWorksite;
  const allEligibleThankedLabel = allEligibleThanked
    ? 'Every eligible colleague has thanked the driver'
    : null;
  const thanksPendingMembers = arrivedWorksite && !allEligibleThanked
    ? (input.thanksPendingMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId))
    : [];
  const thanksPendingCount = thanksPendingMembers.length;
  const thanksPendingLabel = thanksPendingCount > 0
    ? composeThanksPendingLabel({
      members: thanksPendingMembers,
      thanksPendingCount,
    })
    : null;
  const suggestThankDriver = canThankDriver;
  const suggestThankDriverLabel = suggestThankDriver
    ? (journeyCompleted
      ? 'This commute is marked complete. Thank the driver when ready. This is a courtesy signal, not a tip or payment.'
      : 'Thank the driver for this commute when ready. This is a courtesy signal, not a tip or payment.')
    : null;
  const costShareNudge = composeThanksCostShareNudge({
    thankedByMe,
    costShareAgreement: input.costShareAgreement,
    costShareAmountPence: input.costShareAmountPence,
  });
  const suggestCostShareAfterThanks = costShareNudge.suggestCostShareAfterThanks;
  const suggestCostShareAfterThanksLabel =
    costShareNudge.suggestCostShareAfterThanksLabel;
  const costShareAgreement = costShareNudge.costShareAgreement;
  const costShareAmountPence = costShareNudge.costShareAmountPence;
  const costShareDisclaimer = costShareNudge.costShareDisclaimer;
  const canLeaveFeedback =
    Boolean(input.canLeaveFeedback)
    && arrivedWorksite
    && !journeyCompleted
    && feedbackPendingCount > 0;
  const suggestLeaveFeedback = canLeaveFeedback;
  const suggestLeaveFeedbackLabel = suggestLeaveFeedback
    ? 'Share brief commute feedback for colleagues when ready.'
    : null;
  const feedbackPendingLabel = canLeaveFeedback
    ? composeFeedbackPendingLabel({
      members: feedbackPendingMembers,
      feedbackPendingCount,
    })
    : null;
  const passengersAtWorksite =
    passengerArrivedCount > 0 && !arrivedWorksite;
  const underway = Boolean(underwayAt) && !arrivedWorksite && !passengersAtWorksite;
  const boarded =
    (input.boardedCount ?? 0) > 0
    && !underwayAt
    && !arrivedWorksite
    && !passengersAtWorksite;
  const looking =
    Boolean(lookingAt) && !underwayAt && !arrivedWorksite && !passengersAtWorksite;
  const lastCall =
    Boolean(lastCallAt) && !underwayAt && !arrivedWorksite && !passengersAtWorksite;
  const readyToBoard =
    Boolean(readyToBoardAt) && !underwayAt && !arrivedWorksite && !passengersAtWorksite;
  const canMarkBoarded =
    Boolean(input.canMarkBoarded) && !input.boardedByMe && !arrivedWorksite;
  const suggestMarkBoarded =
    canMarkBoarded && (lastCall || readyToBoard) && !underwayAt;
  const suggestMarkBoardedLabel = suggestMarkBoarded
    ? (lastCall
      ? 'Driver has given last call. Mark that you have boarded when ready.'
      : 'Driver is ready for boarding. Mark that you have boarded when ready.')
    : null;
  const arrived =
    Boolean(arrivedAt) && !underwayAt && !arrivedWorksite && !passengersAtWorksite;
  const canMarkWaitingAtPickup =
    Boolean(input.canMarkWaitingAtPickup)
    && !input.waitingAtPickupByMe
    && !arrivedWorksite;
  const suggestMarkWaitingAtPickup =
    canMarkWaitingAtPickup
    && (arrived || looking)
    && !lastCall
    && !readyToBoard
    && !input.boardedByMe
    && !underwayAt;
  const suggestMarkWaitingAtPickupLabel = suggestMarkWaitingAtPickup
    ? (looking
      ? 'Driver is looking at the agreed pickup. Mark that you are waiting when ready.'
      : 'Driver has arrived at the agreed pickup. Mark that you are waiting when ready.')
    : null;
  const enRoute =
    Boolean(departedAt)
    && !arrivedAt
    && !underwayAt
    && !arrivedWorksite
    && !passengersAtWorksite;
  let timingNote =
    'Times are the Circle plan for this journey, not live traffic ETA. Live map tracking comes later.';
  if (journeyCompleted && suggestThankDriver) {
    timingNote =
      'This commute is marked complete. Thank the driver when ready. This is a courtesy signal, not a tip or live GPS confirmation.';
  } else if (journeyCompleted && allEligibleThanked) {
    timingNote =
      'This commute is marked complete. Every eligible colleague has thanked the driver. This is a courtesy signal, not a tip or live GPS confirmation.';
  } else if (journeyCompleted) {
    timingNote =
      'This commute is marked complete. This is a manual signal, not live GPS confirmation.';
  } else if (arrivedWorksite && allEligibleThanked) {
    timingNote =
      'Driver has marked arrival at worksite. Every eligible colleague has thanked the driver. This is a courtesy signal, not a tip or live GPS confirmation.';
  } else if (arrivedWorksite && suggestLeaveFeedback) {
    timingNote =
      'Driver has marked arrival at worksite. Share brief commute feedback when ready. This is a manual signal, not live GPS confirmation.';
  } else if (arrivedWorksite && suggestThankDriver) {
    timingNote =
      'Driver has marked arrival at worksite. Thank the driver when ready. This is a courtesy signal, not a tip or live GPS confirmation.';
  } else if (arrivedWorksite) {
    timingNote =
      'Driver has marked arrival at worksite. This is a manual signal, not live GPS confirmation.';
  } else if (allBoardedArrivedAtWorksite) {
    timingNote =
      'All boarded colleagues have marked arrival at worksite. This is a manual signal, not live GPS confirmation.';
  } else if (passengersAtWorksite) {
    timingNote =
      'One or more colleagues have marked arrival at worksite. This is a manual signal, not live GPS confirmation.';
  } else if (driverDelayed && underway) {
    timingNote =
      `Driver marked ${driverDelayLabel!.toLowerCase()}. Commute to worksite is underway. Planned worksite arrival is still the Circle timetable, not live traffic ETA.`;
  } else if (underway) {
    timingNote =
      'Commute to worksite is underway. Planned worksite arrival is still the Circle timetable, not live traffic ETA.';
  } else if (driverDelayed && allTravellingBoarded) {
    timingNote =
      `Driver marked ${driverDelayLabel!.toLowerCase()}. All travelling colleagues have boarded. Mark commute underway when ready. Planned worksite arrival is still the Circle timetable, not live traffic ETA.`;
  } else if (allTravellingBoarded) {
    timingNote =
      'All travelling colleagues have boarded. Mark commute underway when ready. Planned worksite arrival is still the Circle timetable, not live traffic ETA.';
  } else if (driverDelayed && boarded) {
    timingNote =
      `Driver marked ${driverDelayLabel!.toLowerCase()}. One or more colleagues have boarded. Planned worksite arrival is still the Circle timetable, not live traffic ETA.`;
  } else if (boarded) {
    timingNote =
      'One or more colleagues have boarded. Planned worksite arrival is still the Circle timetable, not live traffic ETA.';
  } else if (lastCall && suggestMarkBoarded) {
    timingNote =
      'Driver has given last call at the agreed pickup. Mark that you have boarded when ready. This is a manual signal, not live GPS.';
  } else if (lastCall) {
    timingNote =
      'Driver has given last call at the agreed pickup. Board now if you are travelling. This is a manual signal, not live GPS.';
  } else if (looking && suggestMarkWaitingAtPickup) {
    timingNote =
      'Driver is looking for a colleague at the agreed pickup. Mark that you are waiting when ready. This is a manual signal, not live GPS.';
  } else if (looking) {
    timingNote =
      'Driver is looking for a colleague at the agreed pickup. This is a manual signal, not live GPS.';
  } else if (readyToBoard && suggestMarkBoarded) {
    timingNote =
      'Driver is ready for boarding at the agreed pickup. Mark that you have boarded when ready. This is a manual signal, not live GPS.';
  } else if (readyToBoard) {
    timingNote =
      'Driver is ready for boarding at the agreed pickup. This is a manual signal, not live GPS.';
  } else if (driverDelayed && arrived && suggestMarkWaitingAtPickup) {
    timingNote =
      `Driver marked ${driverDelayLabel!.toLowerCase()} and is at the agreed pickup. Mark that you are waiting when ready. Worksite arrival is still the Circle plan, not live traffic ETA.`;
  } else if (arrived && suggestMarkWaitingAtPickup) {
    timingNote =
      'Driver has marked arrival at the agreed pickup. Mark that you are waiting when ready. Worksite arrival is still the Circle plan, not live traffic ETA.';
  } else if (driverDelayed && arrived) {
    timingNote =
      `Driver marked ${driverDelayLabel!.toLowerCase()} and is at the agreed pickup. Worksite arrival is still the Circle plan, not live traffic ETA.`;
  } else if (arrived) {
    timingNote =
      'Driver has marked arrival at the agreed pickup. Worksite arrival is still the Circle plan, not live traffic ETA.';
  } else if (driverDelayed && enRoute) {
    timingNote =
      `Driver marked ${driverDelayLabel!.toLowerCase()} while heading to pickup. Arrival window is still the Circle plan, not live traffic ETA.`;
  } else if (enRoute) {
    timingNote =
      'Driver has marked heading to the agreed pickup. Arrival window is still the Circle plan, not live traffic ETA.';
  } else if (driverDelayed) {
    timingNote =
      `Driver marked ${driverDelayLabel!.toLowerCase()}. Planned times are still the Circle timetable, not live traffic ETA.`;
  } else if (passengerDelaySummaryLabel) {
    timingNote =
      `${passengerDelaySummaryLabel}. Planned times are still the Circle timetable, not live traffic ETA.`;
  } else if (hasMappedLandmark && hasMappedWorksite) {
    timingNote =
      'Times are the Circle plan for this journey, not live traffic ETA. Pickup and worksite have public map pins.';
  } else if (hasMappedLandmark) {
    timingNote =
      'Times are the Circle plan for this journey, not live traffic ETA. Pickup has a public landmark pin for a future map view.';
  } else if (hasMappedWorksite) {
    timingNote =
      'Times are the Circle plan for this journey, not live traffic ETA. Worksite has a public map pin for destination directions.';
  }
  const progress = buildProgress({
    enRoute,
    arrivedPickup: arrived,
    boarded,
    underway,
    passengersAtWorksite,
    arrivedWorksite,
    journeyCompleted,
  });
  const signalNow = input.now == null
    ? new Date()
    : typeof input.now === 'string'
      ? new Date(input.now)
      : input.now;
  const activeAgeOptions: ComposeSignalAgeOptions = { warnIfStale: true };
  const microAgeOptions: ComposeSignalAgeOptions = {
    warnIfStale: true,
    staleAfterMinutes: SIGNAL_STALE_MICRO_MINUTES,
  };
  const readinessAgeOptions: ComposeSignalAgeOptions = {
    warnIfStale: true,
    staleAfterMinutes: SIGNAL_STALE_READINESS_MINUTES,
  };
  const arrivalAgeOptions: ComposeSignalAgeOptions = {
    warnIfStale: true,
    staleAfterMinutes: SIGNAL_STALE_ARRIVAL_MINUTES,
  };
  const driverEnRouteAgeLabel = enRoute
    ? composeSignalAgeLabel(input.driverDepartedForPickupAt, signalNow)
    : null;
  const driverEnRouteMayBeStale = enRoute
    ? Boolean(composeSignalStaleHint(input.driverDepartedForPickupAt, signalNow, activeAgeOptions))
    : false;
  const driverArrivedAtPickupAgeLabel = arrived
    ? composeSignalAgeLabel(input.driverArrivedAtPickupAt, signalNow)
    : null;
  const driverArrivedAtPickupMayBeStale = arrived
    ? Boolean(composeSignalStaleHint(input.driverArrivedAtPickupAt, signalNow, activeAgeOptions))
    : false;
  const driverLookingAgeLabel = looking
    ? composeSignalAgeLabel(input.driverLookingAtPickupAt, signalNow)
    : null;
  const driverLookingMayBeStale = looking
    ? Boolean(composeSignalStaleHint(input.driverLookingAtPickupAt, signalNow, microAgeOptions))
    : false;
  const driverLastCallAgeLabel = lastCall
    ? composeSignalAgeLabel(input.driverLastCallAt, signalNow)
    : null;
  const driverLastCallMayBeStale = lastCall
    ? Boolean(composeSignalStaleHint(input.driverLastCallAt, signalNow, microAgeOptions))
    : false;
  const driverReadyToBoardAgeLabel = readyToBoard
    ? composeSignalAgeLabel(input.driverReadyToBoardAt, signalNow)
    : null;
  const driverReadyToBoardMayBeStale = readyToBoard
    ? Boolean(composeSignalStaleHint(input.driverReadyToBoardAt, signalNow, microAgeOptions))
    : false;
  const walkingToPickupAgeLabel = input.walkingToPickupByMe
    ? composeSignalAgeLabel(input.walkingToPickupAt, signalNow)
    : null;
  const walkingToPickupMayBeStale = input.walkingToPickupByMe
    ? Boolean(composeSignalStaleHint(input.walkingToPickupAt, signalNow, readinessAgeOptions))
    : false;
  const waitingAtPickupAgeLabel = input.waitingAtPickupByMe
    ? composeSignalAgeLabel(input.waitingAtPickupAt, signalNow)
    : null;
  const waitingAtPickupMayBeStale = input.waitingAtPickupByMe
    ? Boolean(composeSignalStaleHint(input.waitingAtPickupAt, signalNow, readinessAgeOptions))
    : false;
  const spottedVehicleAgeLabel = input.spottedVehicleByMe
    ? composeSignalAgeLabel(input.spottedVehicleAt, signalNow)
    : null;
  const spottedVehicleMayBeStale = input.spottedVehicleByMe
    ? Boolean(composeSignalStaleHint(input.spottedVehicleAt, signalNow, readinessAgeOptions))
    : false;
  const boardedAgeLabel = input.boardedByMe
    ? composeSignalAgeLabel(input.boardedAt, signalNow)
    : null;
  const boardedMayBeStale = input.boardedByMe
    ? Boolean(composeSignalStaleHint(input.boardedAt, signalNow, arrivalAgeOptions))
    : false;
  const passengerArrivedAtWorksiteAgeLabel = input.passengerArrivedAtWorksiteByMe
    ? composeSignalAgeLabel(input.passengerArrivedAtWorksiteAt, signalNow)
    : null;
  const passengerArrivedAtWorksiteMayBeStale = input.passengerArrivedAtWorksiteByMe
    ? Boolean(composeSignalStaleHint(input.passengerArrivedAtWorksiteAt, signalNow, arrivalAgeOptions))
    : false;
  const passengerDelayedAgeLabel = passengerDelayedByMe
    ? composeSignalAgeLabel(input.passengerDelayedAt, signalNow)
    : null;
  const passengerDelayedMayBeStale = passengerDelayedByMe
    ? Boolean(composeSignalStaleHint(input.passengerDelayedAt, signalNow, activeAgeOptions))
    : false;
  const driverDelayedAgeLabel = driverDelayed
    ? composeSignalAgeLabel(input.driverDelayedAt, signalNow)
    : null;
  const driverDelayedMayBeStale = driverDelayed
    ? Boolean(composeSignalStaleHint(input.driverDelayedAt, signalNow, activeAgeOptions))
    : false;
  const meetingPointAcknowledgedAgeLabel = input.meetingPointAcknowledgedByMe
    ? composeSignalAgeLabel(input.meetingPointAcknowledgedAt, signalNow)
    : null;
  const meetingPointAcknowledgedMayBeStale = input.meetingPointAcknowledgedByMe
    ? Boolean(
      composeSignalStaleHint(
        input.meetingPointAcknowledgedAt,
        signalNow,
        activeAgeOptions,
      ),
    )
    : false;
  const skippedTodayAgeLabel = input.skippedTodayByMe
    ? composeSignalAgeLabel(input.skippedTodayAt, signalNow)
    : null;
  const skippedTodayMayBeStale = input.skippedTodayByMe
    ? Boolean(composeSignalStaleHint(input.skippedTodayAt, signalNow, activeAgeOptions))
    : false;
  const thankedDriverAgeLabel = thankedByMe
    ? composeSignalAgeLabel(input.thankedDriverAt, signalNow)
    : null;
  const thankedDriverMayBeStale = thankedByMe
    ? Boolean(composeSignalStaleHint(input.thankedDriverAt, signalNow, activeAgeOptions))
    : false;
  const feedbackSubmittedAgeLabel = input.feedbackSubmittedAt
    ? composeSignalAgeLabel(input.feedbackSubmittedAt, signalNow)
    : null;
  const feedbackSubmittedMayBeStale = Boolean(input.feedbackSubmittedAt)
    ? Boolean(
      composeSignalStaleHint(input.feedbackSubmittedAt, signalNow, activeAgeOptions),
    )
    : false;
  const driverUnderwayAgeLabel = underway
    ? composeSignalAgeLabel(input.driverUnderwayToWorksiteAt, signalNow)
    : null;
  const driverUnderwayMayBeStale = underway
    ? Boolean(composeSignalStaleHint(input.driverUnderwayToWorksiteAt, signalNow, activeAgeOptions))
    : false;
  const driverArrivedAtWorksiteAgeLabel = arrivedWorksite
    ? composeSignalAgeLabel(input.driverArrivedAtWorksiteAt, signalNow)
    : null;
  const driverArrivedAtWorksiteMayBeStale = arrivedWorksite
    ? Boolean(composeSignalStaleHint(input.driverArrivedAtWorksiteAt, signalNow, arrivalAgeOptions))
    : false;
  const journeyCompletedAgeLabel = journeyCompleted
    ? composeSignalAgeLabel(input.driverMarkedCompleteAt, signalNow)
    : null;
  const progressSignal: {
    at: Date | string | null | undefined;
    options?: ComposeSignalAgeOptions;
  } = journeyCompleted
    ? { at: input.driverMarkedCompleteAt }
    : arrivedWorksite
      ? { at: input.driverArrivedAtWorksiteAt, options: arrivalAgeOptions }
      : passengersAtWorksite
        ? { at: input.passengerArrivedAtWorksiteAt, options: arrivalAgeOptions }
        : underway
          ? { at: input.driverUnderwayToWorksiteAt, options: activeAgeOptions }
          : arrived
            ? lastCall
              ? { at: input.driverLastCallAt, options: microAgeOptions }
              : looking
                ? { at: input.driverLookingAtPickupAt, options: microAgeOptions }
                : readyToBoard
                  ? { at: input.driverReadyToBoardAt, options: microAgeOptions }
                  : { at: input.driverArrivedAtPickupAt, options: activeAgeOptions }
            : enRoute
              ? { at: input.driverDepartedForPickupAt, options: activeAgeOptions }
              : { at: null };
  // Progress and individual age labels stay pure; MayBeStale / progressStaleHint carry warnings.
  const progressAgePure = progressSignal.at
    ? composeSignalAgeLabel(progressSignal.at, signalNow)
    : null;
  const lastRefreshedLabel = composeSignalLastRefreshedLabel(
    progressSignal.at,
    signalNow,
  );
  const progressStaleHint = composeSignalStaleHint(
    progressSignal.at,
    signalNow,
    progressSignal.options,
  );
  const canClearProgressSignal = journeyCompleted
    ? false
    : arrivedWorksite
      ? Boolean(input.canClearArrivedAtWorksite)
      : passengersAtWorksite
        ? Boolean(input.canClearPassengerArrivedAtWorksite)
          && Boolean(input.passengerArrivedAtWorksiteByMe)
        : underway
          ? Boolean(input.canClearJourneyUnderway)
          : arrived
            ? lastCall
              ? Boolean(input.canClearDriverLastCall)
              : looking
                ? Boolean(input.canClearDriverLooking)
                : readyToBoard
                  ? Boolean(input.canClearDriverReadyToBoard)
                  : Boolean(input.canClearDriverArrived)
            : enRoute
              ? Boolean(input.canClearDriverEnRoute)
              : false;
  const suggestRefreshStaleSignal =
    Boolean(progressStaleHint) && canClearProgressSignal;
  const suggestRefreshStaleSignalLabel = suggestRefreshStaleSignal
    ? 'This progress mark may be out of date. Confirm it is still accurate, or clear it if not.'
    : null;
  const canClearBoardedForRefresh =
    Boolean(input.canClearBoarded) && Boolean(input.boardedByMe) && !arrivedWorksite;
  const canClearSpottedForRefresh =
    Boolean(input.canClearSpottedVehicle)
    && Boolean(input.spottedVehicleByMe)
    && !arrivedWorksite;
  const canClearWaitingForRefresh =
    Boolean(input.canClearWaitingAtPickup)
    && Boolean(input.waitingAtPickupByMe)
    && !input.boardedByMe
    && !arrivedWorksite;
  const canClearWalkingForRefresh =
    Boolean(input.canClearWalkingToPickup)
    && Boolean(input.walkingToPickupByMe)
    && !input.waitingAtPickupByMe
    && !input.boardedByMe
    && !arrivedWorksite;
  const suggestRefreshStaleWalkingToPickup =
    !journeyCompleted && walkingToPickupMayBeStale && canClearWalkingForRefresh;
  const suggestRefreshStaleWaitingAtPickup =
    !journeyCompleted && waitingAtPickupMayBeStale && canClearWaitingForRefresh;
  const suggestRefreshStaleSpottedVehicle =
    !journeyCompleted && spottedVehicleMayBeStale && canClearSpottedForRefresh;
  const suggestRefreshStaleBoarded =
    !journeyCompleted && boardedMayBeStale && canClearBoardedForRefresh;
  const suggestRefreshStaleReadiness =
    suggestRefreshStaleWalkingToPickup
    || suggestRefreshStaleWaitingAtPickup
    || suggestRefreshStaleSpottedVehicle
    || suggestRefreshStaleBoarded;
  const suggestRefreshStaleReadinessLabel = suggestRefreshStaleReadiness
    ? 'A pickup readiness mark may be out of date. Confirm each stale mark is still accurate, or clear it if not.'
    : null;
  const canClearDriverDelayedForRefresh =
    Boolean(input.canClearDriverDelayed) && driverDelayed && !arrivedWorksite;
  const canClearPassengerDelayedForRefresh =
    Boolean(input.canClearPassengerDelayed)
    && passengerDelayedByMe
    && !arrivedWorksite;
  const suggestRefreshStaleDriverDelayed =
    !journeyCompleted && driverDelayedMayBeStale && canClearDriverDelayedForRefresh;
  const suggestRefreshStalePassengerDelayed =
    !journeyCompleted
    && passengerDelayedMayBeStale
    && canClearPassengerDelayedForRefresh;
  const suggestRefreshStaleDelayLabel =
    suggestRefreshStaleDriverDelayed || suggestRefreshStalePassengerDelayed
      ? 'A delay estimate may be out of date. Confirm it is still accurate, or clear it if not.'
      : null;
  const canClearSkipTodayForRefresh =
    Boolean(input.canClearSkipToday)
    && Boolean(input.skippedTodayByMe)
    && !arrivedWorksite;
  const suggestRefreshStaleSkipToday =
    !journeyCompleted && skippedTodayMayBeStale && canClearSkipTodayForRefresh;
  const suggestRefreshStaleSkipTodayLabel = suggestRefreshStaleSkipToday
    ? 'This skip mark may be out of date. Confirm you still cannot make this pickup, or clear it if you can.'
    : null;
  const canClearMeetingPointAckForRefresh =
    Boolean(input.canClearMeetingPointAcknowledged)
    && Boolean(input.meetingPointAcknowledgedByMe)
    && !input.walkingToPickupByMe
    && !input.waitingAtPickupByMe
    && !input.boardedByMe
    && !input.spottedVehicleByMe
    && !input.passengerDelayedByMe
    && !arrivedWorksite;
  const suggestRefreshStaleMeetingPointAck =
    !journeyCompleted
    && meetingPointAcknowledgedMayBeStale
    && canClearMeetingPointAckForRefresh;
  const suggestRefreshStaleMeetingPointAckLabel = suggestRefreshStaleMeetingPointAck
    ? 'This pickup acknowledgement may be out of date. Confirm it is still accurate, or clear it if not.'
    : null;
  const suggestRefreshStaleThanks =
    thankedDriverMayBeStale && canClearThanks;
  const suggestRefreshStaleThanksLabel = suggestRefreshStaleThanks
    ? 'This thank-you mark may be out of date. Confirm it is still accurate, or clear it if not.'
    : null;
  const canClearFeedbackAllowed = Boolean(input.canClearFeedback) && arrivedWorksite;
  const canChangeFeedbackAllowed =
    Boolean(input.canChangeFeedback ?? input.canClearFeedback)
    && arrivedWorksite
    && !journeyCompleted;
  const feedbackTargetsWithStale = (input.feedbackTargets ?? []).map((target) => {
    const alreadySubmitted = Boolean(target.alreadySubmitted);
    const submittedMayBeStale = alreadySubmitted
      ? Boolean(composeSignalStaleHint(target.submittedAt, signalNow, activeAgeOptions))
      : false;
    const canClear = alreadySubmitted
      && (
        typeof target.canClear === 'boolean'
          ? target.canClear
          : canClearFeedbackAllowed
      );
    const canChangeTags = alreadySubmitted
      && (
        typeof target.canChangeTags === 'boolean'
          ? target.canChangeTags
          : canChangeFeedbackAllowed
      );
    const tags = alreadySubmitted
      ? (target.tags ?? []).map((tag) => String(tag)).filter((tag) => tag.length > 0)
      : [];
    const tagLabels = alreadySubmitted
      ? (target.tagLabels ?? []).map((label) => String(label).trim()).filter((label) => label.length > 0)
      : [];
    const suggestRefreshStale =
      alreadySubmitted && submittedMayBeStale && arrivedWorksite && canClear;
    return {
      ...target,
      alreadySubmitted,
      submittedMayBeStale,
      suggestRefreshStale,
      canClear,
      canChangeTags,
      tags,
      tagLabels,
      submittedAgeLabel: alreadySubmitted
        ? (target.submittedAgeLabel
          ?? composeSignalAgeLabel(target.submittedAt, signalNow))
        : null,
    };
  });
  const hasSubmittedFeedback = Boolean(input.feedbackSubmittedAt)
    || feedbackTargetsWithStale.some((target) => target.alreadySubmitted);
  const canClearFeedback =
    canClearFeedbackAllowed
    && feedbackTargetsWithStale.some((target) => target.canClear);
  const canChangeFeedback =
    canChangeFeedbackAllowed
    && feedbackTargetsWithStale.some((target) => target.canChangeTags);
  const suggestRefreshStaleFeedback =
    arrivedWorksite
    && (
      feedbackSubmittedMayBeStale
      || feedbackTargetsWithStale.some((target) => target.suggestRefreshStale)
    )
    && hasSubmittedFeedback
    && canClearFeedback;
  const suggestRefreshStaleFeedbackLabel = suggestRefreshStaleFeedback
    ? 'Your commute feedback may be out of date. Confirm each stale colleague mark is still accurate, or clear it if not.'
    : null;
  const progressLabelWithAge = progressAgePure
    ? `${progress.progressLabel} · ${progressAgePure}`
    : progress.progressLabel;
  const plannedPickupLabel = composePlannedPickupLabel(
    window?.start ?? null,
    window?.end ?? null,
  );
  const plannedDestinationLabel = composePlannedDestinationLabel(arrival);
  const vehicleDisplay = composeVehicleDisplay({
    vehicleSummary: input.vehicleSummary,
    vehicleColour: input.vehicleColour,
    vehicleRegistration: input.vehicleRegistration,
  });
  const seatFillLabel = composeSeatFillLabel({
    seatCapacity: input.seatCapacity,
    confirmedCount: input.confirmedCount,
    boardedCount: input.boardedCount,
    travellingToWorksiteCount: input.travellingToWorksiteCount,
    passengerArrivedAtWorksiteCount: input.passengerArrivedAtWorksiteCount,
  });
  const meetingPointLabel = input.meetingPointLabel?.trim() || null;
  const pickupRecognitionNote = input.pickupRecognitionNote?.trim() || null;
  const driverFirstName = input.driverFirstName ?? null;
  return {
    meetingPointLabel,
    pickupRecognitionNote,
    meetingPlaceId: input.meetingPlaceId ?? null,
    meetingPlaceApproxLatitude: input.meetingPlaceApproxLatitude ?? null,
    meetingPlaceApproxLongitude: input.meetingPlaceApproxLongitude ?? null,
    meetingPointAcknowledgedCount: Math.max(
      0,
      Math.round(input.meetingPointAcknowledgedCount ?? 0),
    ),
    meetingPointAcknowledgedByMe: input.meetingPointAcknowledgedByMe ?? false,
    canClearMeetingPointAcknowledged:
      Boolean(input.canClearMeetingPointAcknowledged)
      && Boolean(input.meetingPointAcknowledgedByMe)
      && !input.walkingToPickupByMe
      && !input.waitingAtPickupByMe
      && !input.boardedByMe
      && !input.spottedVehicleByMe
      && !input.passengerDelayedByMe
      && !arrivedWorksite,
    meetingPointAcknowledgedMembers: (input.meetingPointAcknowledgedMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    meetingPointAcknowledgedLabel: composeMeetingPointAcknowledgedLabel({
      members: input.meetingPointAcknowledgedMembers,
      meetingPointAcknowledgedCount: input.meetingPointAcknowledgedCount,
      meetingPointAcknowledgedByMe: input.meetingPointAcknowledgedByMe,
    }),
    waitingAtPickupCount: input.waitingAtPickupCount ?? 0,
    waitingAtPickupByMe: input.waitingAtPickupByMe ?? false,
    canMarkWaitingAtPickup,
    suggestMarkWaitingAtPickup,
    suggestMarkWaitingAtPickupLabel,
    canClearWaitingAtPickup:
      Boolean(input.canClearWaitingAtPickup)
      && Boolean(input.waitingAtPickupByMe)
      && !input.boardedByMe
      && !arrivedWorksite,
    waitingAtPickupMembers: (input.waitingAtPickupMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    waitingAtPickupLabel: composeWaitingAtPickupLabel({
      members: input.waitingAtPickupMembers,
      waitingAtPickupCount: input.waitingAtPickupCount,
      waitingAtPickupByMe: input.waitingAtPickupByMe,
    }),
    spottedVehicleCount: Math.max(0, Math.round(input.spottedVehicleCount ?? 0)),
    spottedVehicleByMe: Boolean(input.spottedVehicleByMe),
    canMarkSpottedVehicle:
      Boolean(input.canMarkSpottedVehicle)
      && !input.spottedVehicleByMe
      && !arrivedWorksite,
    canClearSpottedVehicle:
      Boolean(input.canClearSpottedVehicle)
      && Boolean(input.spottedVehicleByMe)
      && !arrivedWorksite,
    spottedVehicleMembers: (input.spottedVehicleMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    spottedVehicleLabel: composeSpottedVehicleLabel({
      members: input.spottedVehicleMembers,
      spottedVehicleCount: input.spottedVehicleCount,
      spottedVehicleByMe: input.spottedVehicleByMe,
    }),
    walkingToPickupCount: input.walkingToPickupCount ?? 0,
    walkingToPickupByMe: input.walkingToPickupByMe ?? false,
    canMarkWalkingToPickup:
      Boolean(input.canMarkWalkingToPickup)
      && !input.walkingToPickupByMe
      && !input.waitingAtPickupByMe
      && !arrivedWorksite,
    canClearWalkingToPickup:
      Boolean(input.canClearWalkingToPickup)
      && Boolean(input.walkingToPickupByMe)
      && !input.waitingAtPickupByMe
      && !input.boardedByMe
      && !arrivedWorksite,
    walkingToPickupMembers: (input.walkingToPickupMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    walkingToPickupLabel: composeWalkingToPickupLabel({
      members: input.walkingToPickupMembers,
      walkingToPickupCount: input.walkingToPickupCount,
      walkingToPickupByMe: input.walkingToPickupByMe,
    }),
    boardedCount: input.boardedCount ?? 0,
    boardedByMe: input.boardedByMe ?? false,
    canMarkBoarded,
    suggestMarkBoarded,
    suggestMarkBoardedLabel,
    canClearBoarded:
      Boolean(input.canClearBoarded) && Boolean(input.boardedByMe) && !arrivedWorksite,
    boardedMembers: (input.boardedMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    boardedLabel: composeBoardedLabel({
      members: input.boardedMembers,
      boardedCount: input.boardedCount,
      boardedByMe: input.boardedByMe,
    }),
    passengerArrivedAtWorksiteCount: Math.max(
      0,
      Math.round(input.passengerArrivedAtWorksiteCount ?? 0),
    ),
    passengerArrivedAtWorksiteByMe: Boolean(input.passengerArrivedAtWorksiteByMe),
    canMarkPassengerArrivedAtWorksite:
      Boolean(input.canMarkPassengerArrivedAtWorksite)
      && !input.passengerArrivedAtWorksiteByMe,
    canClearPassengerArrivedAtWorksite:
      Boolean(input.canClearPassengerArrivedAtWorksite)
      && Boolean(input.passengerArrivedAtWorksiteByMe),
    passengerArrivedAtWorksiteMembers: (input.passengerArrivedAtWorksiteMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    passengerArrivedAtWorksiteLabel: composePassengerArrivedAtWorksiteLabel({
      members: input.passengerArrivedAtWorksiteMembers,
      passengerArrivedAtWorksiteCount: input.passengerArrivedAtWorksiteCount,
      passengerArrivedAtWorksiteByMe: input.passengerArrivedAtWorksiteByMe,
    }),
    allBoardedArrivedAtWorksite,
    allBoardedArrivedAtWorksiteLabel,
    seatCapacity:
      input.seatCapacity != null && Number.isFinite(input.seatCapacity) && input.seatCapacity > 0
        ? Math.round(input.seatCapacity)
        : null,
    confirmedCount:
      input.confirmedCount != null && Number.isFinite(input.confirmedCount)
        ? Math.max(0, Math.round(input.confirmedCount))
        : 0,
    confirmedByMe: Boolean(input.confirmedByMe),
    confirmedMembers: (input.confirmedMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    confirmedLabel: composeConfirmedTravellingLabel({
      members: input.confirmedMembers,
      confirmedCount: input.confirmedCount,
      confirmedByMe: input.confirmedByMe,
    }),
    awaitingConfirmationCount: Math.max(
      0,
      Math.round(input.awaitingConfirmationCount ?? 0),
    ),
    awaitingConfirmationByMe: Boolean(input.awaitingConfirmationByMe),
    awaitingConfirmationMembers: (input.awaitingConfirmationMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    awaitingConfirmationLabel: composeAwaitingConfirmationLabel({
      members: input.awaitingConfirmationMembers,
      awaitingConfirmationCount: input.awaitingConfirmationCount,
      awaitingConfirmationByMe: input.awaitingConfirmationByMe,
    }),
    seatFillLabel,
    driverDepartedForPickupAt: departedAt,
    driverArrivedAtPickupAt: arrivedAt,
    driverLookingAtPickupAt: lookingAt,
    driverLastCallAt: lastCallAt,
    driverReadyToBoardAt: readyToBoardAt,
    driverUnderwayToWorksiteAt: underwayAt,
    driverArrivedAtWorksiteAt: arrivedWorksiteAt,
    driverEnRouteToPickup: enRoute,
    driverArrivedAtPickup: arrived,
    driverLookingAtPickup: looking,
    driverLastCall: lastCall,
    driverReadyToBoard: readyToBoard,
    driverUnderwayToWorksite: underway,
    driverArrivedAtWorksite: arrivedWorksite,
    canMarkDriverEnRoute:
      Boolean(input.canMarkDriverEnRoute)
      && !departedAt
      && !arrivedAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canClearDriverEnRoute:
      Boolean(input.canClearDriverEnRoute)
      && Boolean(departedAt)
      && !arrivedAt
      && !lookingAt
      && !lastCallAt
      && !readyToBoardAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canMarkDriverArrived:
      Boolean(input.canMarkDriverArrived)
      && !arrivedAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canClearDriverArrived:
      Boolean(input.canClearDriverArrived)
      && Boolean(arrivedAt)
      && !lookingAt
      && !lastCallAt
      && !readyToBoardAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canMarkDriverLooking:
      Boolean(input.canMarkDriverLooking)
      && !lookingAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canClearDriverLooking:
      Boolean(input.canClearDriverLooking)
      && Boolean(lookingAt)
      && !lastCallAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canMarkDriverLastCall:
      Boolean(input.canMarkDriverLastCall)
      && !lastCallAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canClearDriverLastCall:
      Boolean(input.canClearDriverLastCall)
      && Boolean(lastCallAt)
      && !underwayAt
      && !arrivedWorksiteAt,
    canMarkDriverReadyToBoard:
      Boolean(input.canMarkDriverReadyToBoard)
      && !readyToBoardAt
      && !underwayAt
      && !arrivedWorksiteAt,
    canClearDriverReadyToBoard:
      Boolean(input.canClearDriverReadyToBoard)
      && Boolean(readyToBoardAt)
      && !underwayAt
      && !arrivedWorksiteAt,
    canMarkJourneyUnderway,
    canClearJourneyUnderway:
      Boolean(input.canClearJourneyUnderway) && Boolean(underwayAt) && !arrivedWorksiteAt,
    allTravellingBoarded,
    allTravellingBoardedLabel,
    suggestMarkJourneyUnderway,
    suggestMarkJourneyUnderwayLabel,
    canMarkArrivedAtWorksite,
    canClearArrivedAtWorksite:
      Boolean(input.canClearArrivedAtWorksite)
      && Boolean(arrivedWorksiteAt)
      && !journeyCompleted,
    suggestMarkArrivedAtWorksite,
    suggestMarkArrivedAtWorksiteLabel,
    suggestLeaveFeedback,
    suggestLeaveFeedbackLabel,
    journeyCompleted,
    journeyCompletedAt,
    driverEnRouteAgeLabel,
    driverEnRouteMayBeStale,
    driverArrivedAtPickupAgeLabel,
    driverArrivedAtPickupMayBeStale,
    driverLookingAgeLabel,
    driverLookingMayBeStale,
    driverLastCallAgeLabel,
    driverLastCallMayBeStale,
    driverReadyToBoardAgeLabel,
    driverReadyToBoardMayBeStale,
    walkingToPickupAgeLabel,
    walkingToPickupMayBeStale,
    waitingAtPickupAgeLabel,
    waitingAtPickupMayBeStale,
    spottedVehicleAgeLabel,
    spottedVehicleMayBeStale,
    boardedAgeLabel,
    boardedMayBeStale,
    passengerArrivedAtWorksiteAgeLabel,
    passengerArrivedAtWorksiteMayBeStale,
    passengerDelayedAgeLabel,
    passengerDelayedMayBeStale,
    driverDelayedAgeLabel,
    driverDelayedMayBeStale,
    meetingPointAcknowledgedAgeLabel,
    meetingPointAcknowledgedMayBeStale,
    skippedTodayAgeLabel,
    skippedTodayMayBeStale,
    thankedDriverAgeLabel,
    thankedDriverMayBeStale,
    feedbackSubmittedAgeLabel,
    feedbackSubmittedMayBeStale,
    driverUnderwayAgeLabel,
    driverUnderwayMayBeStale,
    driverArrivedAtWorksiteAgeLabel,
    driverArrivedAtWorksiteMayBeStale,
    journeyCompletedAgeLabel,
    canMarkJourneyComplete,
    canClearJourneyComplete,
    journeyCompleteExpiresAt: input.journeyCompleteExpiresAt
      ? (input.journeyCompleteExpiresAt instanceof Date
        ? input.journeyCompleteExpiresAt.toISOString()
        : String(input.journeyCompleteExpiresAt))
      : (canClearJourneyComplete && input.driverMarkedCompleteAt
        ? workingDayExpiresAt(input.driverMarkedCompleteAt).toISOString()
        : null),
    journeyCompleteWorkingDayNote: input.journeyCompleteWorkingDayNote?.trim()
      || (canClearJourneyComplete
        ? 'Completed journeys archive after the workplace completed window.'
        : null),
    suggestMarkJourneyComplete,
    suggestMarkJourneyCompleteLabel,
    suggestCopyTripSummary,
    suggestCopyTripSummaryLabel,
    thanksCount,
    thankedByMe,
    canThankDriver,
    canClearThanks,
    thanksExpiresAt: input.thanksExpiresAt
      ? (input.thanksExpiresAt instanceof Date
        ? input.thanksExpiresAt.toISOString()
        : String(input.thanksExpiresAt))
      : (thankedByMe && input.thankedDriverAt
        ? workingDayExpiresAt(input.thankedDriverAt).toISOString()
        : null),
    thanksWorkingDayNote: input.thanksWorkingDayNote?.trim()
      || (thankedByMe
        ? 'Thank-you marks clear after the working day (UTC).'
        : null),
    thanksMembers,
    thanksLabel,
    allEligibleThanked,
    allEligibleThankedLabel,
    thanksPendingCount,
    thanksPendingMembers,
    thanksPendingLabel,
    suggestThankDriver,
    suggestThankDriverLabel,
    suggestCostShareAfterThanks,
    suggestCostShareAfterThanksLabel,
    costShareAgreement,
    costShareAmountPence,
    costShareDisclaimer,
    driverDelayedAt: delayedAt,
    driverDelayMinutes: driverDelayed ? delayMinutes : null,
    driverDelayed,
    canMarkDriverDelayed:
      Boolean(input.canMarkDriverDelayed) && !arrivedWorksiteAt,
    canClearDriverDelayed:
      Boolean(input.canClearDriverDelayed)
      && driverDelayed
      && !arrivedWorksiteAt,
    driverDelayLeg,
    driverDelayLabel,
    passengerDelayedCount,
    passengerDelayedByMe,
    passengerDelayMinutes: passengerDelayedByMe ? passengerDelayMinutes : null,
    passengerDelayLabel,
    passengerDelaySummaryLabel,
    passengerDelayedMembers,
    canMarkPassengerDelayed:
      Boolean(input.canMarkPassengerDelayed)
      && !passengerDelayedByMe
      && !arrivedWorksiteAt,
    canClearPassengerDelayed:
      Boolean(input.canClearPassengerDelayed)
      && passengerDelayedByMe
      && !arrivedWorksiteAt,
    delayWorkingDayNote: input.delayWorkingDayNote?.trim()
      || (
        (driverDelayed || passengerDelayedByMe)
          ? 'Delay marks clear after the working day (UTC).'
          : null
      ),
    skippedTodayCount: Math.max(0, Math.round(input.skippedTodayCount ?? 0)),
    skippedTodayByMe: Boolean(input.skippedTodayByMe),
    canSkipToday:
      Boolean(input.canSkipToday)
      && !input.skippedTodayByMe
      && !arrivedWorksiteAt,
    canClearSkipToday:
      Boolean(input.canClearSkipToday)
      && Boolean(input.skippedTodayByMe)
      && !arrivedWorksiteAt,
    skipWorkingDayNote: (
      typeof input.skipWorkingDayNote === 'string'
        ? input.skipWorkingDayNote.trim() || null
        : input.skippedTodayByMe || (input.skippedTodayCount ?? 0) > 0
          ? 'Skip-today marks clear after the working day (UTC).'
          : null
    ),
    skippedTodayMembers: (input.skippedTodayMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    skippedTodayLabel: composeSkippedTodayLabel({
      members: input.skippedTodayMembers,
      skippedTodayCount: input.skippedTodayCount,
      skippedTodayByMe: input.skippedTodayByMe,
    }),
    expectedAtPickupCount: Math.max(0, Math.round(input.expectedAtPickupCount ?? 0)),
    expectedAtPickupByMe: Boolean(input.expectedAtPickupByMe),
    expectedAtPickupMembers: (input.expectedAtPickupMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    expectedAtPickupLabel: composeExpectedAtPickupLabel({
      members: input.expectedAtPickupMembers,
      expectedAtPickupCount: input.expectedAtPickupCount,
      expectedAtPickupByMe: input.expectedAtPickupByMe,
    }),
    travellingToWorksiteCount: Math.max(
      0,
      Math.round(input.travellingToWorksiteCount ?? 0),
    ),
    travellingToWorksiteByMe: Boolean(input.travellingToWorksiteByMe),
    travellingToWorksiteMembers: (input.travellingToWorksiteMembers ?? [])
      .map((member) => ({
        profileId: member.profileId,
        firstName: member.firstName?.trim() || 'Colleague',
      }))
      .filter((member) => Boolean(member.profileId)),
    travellingToWorksiteLabel: composeTravellingToWorksiteLabel({
      members: input.travellingToWorksiteMembers,
      travellingToWorksiteCount: input.travellingToWorksiteCount,
      travellingToWorksiteByMe: input.travellingToWorksiteByMe,
    }),
    feedbackTargets: feedbackTargetsWithStale.map((target) => ({
      profileId: target.profileId,
      firstName: target.firstName?.trim() || 'Colleague',
      alreadySubmitted: target.alreadySubmitted,
      submittedAt: target.alreadySubmitted && target.submittedAt
        ? (target.submittedAt instanceof Date
          ? target.submittedAt.toISOString()
          : String(target.submittedAt))
        : null,
      submittedAgeLabel: target.submittedAgeLabel ?? null,
      submittedMayBeStale: Boolean(target.submittedMayBeStale),
      suggestRefreshStale: Boolean(target.suggestRefreshStale),
      canClear: Boolean(target.canClear),
      canChangeTags: Boolean(target.canChangeTags),
      tags: target.tags ?? [],
      tagLabels: target.tagLabels ?? [],
    })),
    canClearFeedback,
    canChangeFeedback,
    canLeaveFeedback,
    feedbackTagOptions: input.feedbackTagOptions ?? [],
    feedbackPendingCount,
    feedbackPendingMembers,
    feedbackPendingLabel,
    feedbackExpiresAt: input.feedbackExpiresAt
      ? (input.feedbackExpiresAt instanceof Date
        ? input.feedbackExpiresAt.toISOString()
        : String(input.feedbackExpiresAt))
      : null,
    feedbackWorkingDayNote: input.feedbackWorkingDayNote?.trim() || null,
    progressPhase: progress.progressPhase,
    progressLabel: progressLabelWithAge,
    lastRefreshedLabel,
    progressStaleHint,
    suggestRefreshStaleSignal,
    suggestRefreshStaleSignalLabel,
    suggestRefreshStaleReadiness,
    suggestRefreshStaleReadinessLabel,
    suggestRefreshStaleWalkingToPickup,
    suggestRefreshStaleWaitingAtPickup,
    suggestRefreshStaleSpottedVehicle,
    suggestRefreshStaleBoarded,
    suggestRefreshStaleDriverDelayed,
    suggestRefreshStalePassengerDelayed,
    suggestRefreshStaleDelayLabel,
    suggestRefreshStaleSkipToday,
    suggestRefreshStaleSkipTodayLabel,
    suggestRefreshStaleMeetingPointAck,
    suggestRefreshStaleMeetingPointAckLabel,
    suggestRefreshStaleThanks,
    suggestRefreshStaleThanksLabel,
    suggestRefreshStaleFeedback,
    suggestRefreshStaleFeedbackLabel,
    progressSteps: progress.progressSteps,
    departureWindow: input.departureWindow,
    departureWindowStartMinutes: window?.start ?? null,
    departureWindowEndMinutes: window?.end ?? null,
    plannedWorksiteArrivalMinutes: arrival,
    plannedPickupLabel,
    plannedDestinationLabel,
    worksiteName: input.worksiteName,
    workplaceName: input.workplaceName,
    worksiteApproxLatitude: input.worksiteApproxLatitude ?? null,
    worksiteApproxLongitude: input.worksiteApproxLongitude ?? null,
    driverFirstName,
    vehicleSummary: input.vehicleSummary?.trim() || null,
    vehicleColour: input.vehicleColour?.trim() || null,
    vehicleRegistration: input.vehicleRegistration?.trim().toUpperCase() || null,
    vehicleDisplay,
    timingNote,
    summaryCopy: composeTripSummaryCopy({
      workplaceName: input.workplaceName,
      worksiteName: input.worksiteName,
      meetingPointLabel,
      pickupRecognitionNote,
      plannedPickupLabel,
      plannedDestinationLabel,
      vehicleDisplay,
      driverFirstName,
      driverDelayLabel,
      passengerDelaySummaryLabel,
      progressLabel: progressLabelWithAge,
      seatFillLabel,
      pickupMapsUrl:
        input.meetingPlaceApproxLatitude != null
        && input.meetingPlaceApproxLongitude != null
          ? buildPickupMapsUrl({
            latitude: input.meetingPlaceApproxLatitude,
            longitude: input.meetingPlaceApproxLongitude,
            label: meetingPointLabel,
          })
          : null,
      worksiteMapsUrl: input.worksiteName?.trim()
        ? buildWorksiteMapsUrl({
          worksiteName: input.worksiteName,
          workplaceName: input.workplaceName,
          latitude: input.worksiteApproxLatitude,
          longitude: input.worksiteApproxLongitude,
        })
        : null,
      confirmedLabel: composeConfirmedTravellingLabel({
        members: input.confirmedMembers,
        confirmedCount: input.confirmedCount,
        confirmedByMe: input.confirmedByMe,
      }),
      awaitingConfirmationLabel: composeAwaitingConfirmationLabel({
        members: input.awaitingConfirmationMembers,
        awaitingConfirmationCount: input.awaitingConfirmationCount,
        awaitingConfirmationByMe: input.awaitingConfirmationByMe,
      }),
      meetingPointAcknowledgedLabel: composeMeetingPointAcknowledgedLabel({
        members: input.meetingPointAcknowledgedMembers,
        meetingPointAcknowledgedCount: input.meetingPointAcknowledgedCount,
        meetingPointAcknowledgedByMe: input.meetingPointAcknowledgedByMe,
      }),
      skippedTodayLabel: composeSkippedTodayLabel({
        members: input.skippedTodayMembers,
        skippedTodayCount: input.skippedTodayCount,
        skippedTodayByMe: input.skippedTodayByMe,
      }),
      expectedAtPickupLabel: composeExpectedAtPickupLabel({
        members: input.expectedAtPickupMembers,
        expectedAtPickupCount: input.expectedAtPickupCount,
        expectedAtPickupByMe: input.expectedAtPickupByMe,
      }),
      travellingToWorksiteLabel: composeTravellingToWorksiteLabel({
        members: input.travellingToWorksiteMembers,
        travellingToWorksiteCount: input.travellingToWorksiteCount,
        travellingToWorksiteByMe: input.travellingToWorksiteByMe,
      }),
      waitingAtPickupLabel: composeWaitingAtPickupLabel({
        members: input.waitingAtPickupMembers,
        waitingAtPickupCount: input.waitingAtPickupCount,
        waitingAtPickupByMe: input.waitingAtPickupByMe,
      }),
      suggestMarkWaitingAtPickupLabel,
      spottedVehicleLabel: composeSpottedVehicleLabel({
        members: input.spottedVehicleMembers,
        spottedVehicleCount: input.spottedVehicleCount,
        spottedVehicleByMe: input.spottedVehicleByMe,
      }),
      boardedLabel: composeBoardedLabel({
        members: input.boardedMembers,
        boardedCount: input.boardedCount,
        boardedByMe: input.boardedByMe,
      }),
      suggestMarkBoardedLabel,
      allTravellingBoardedLabel,
      suggestMarkJourneyUnderwayLabel,
      passengerArrivedAtWorksiteLabel: composePassengerArrivedAtWorksiteLabel({
        members: input.passengerArrivedAtWorksiteMembers,
        passengerArrivedAtWorksiteCount: input.passengerArrivedAtWorksiteCount,
        passengerArrivedAtWorksiteByMe: input.passengerArrivedAtWorksiteByMe,
      }),
      allBoardedArrivedAtWorksiteLabel,
      feedbackPendingLabel,
      suggestLeaveFeedbackLabel,
      suggestThankDriverLabel,
      suggestCostShareAfterThanksLabel,
      suggestMarkJourneyCompleteLabel,
      journeyCompleted,
      completedTripDeepLink: journeyCompleted
        ? completedTripContextRoute(input.journeyId)
        : null,
      thanksLabel,
      allEligibleThankedLabel,
      thanksPendingLabel,
      walkingToPickupLabel: composeWalkingToPickupLabel({
        members: input.walkingToPickupMembers,
        walkingToPickupCount: input.walkingToPickupCount,
        walkingToPickupByMe: input.walkingToPickupByMe,
      }),
    }),
  };
}
