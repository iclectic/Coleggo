/**
 * Rough optional cost-share suggestion for colleagues.
 * This is not a fare, not driver earnings, and not a marketplace price.
 */

export interface CostShareSuggestionInput {
  dayCount: number;
  seatCount: number;
  memberCount: number;
  /** Optional rough corridor band: short / medium / long. */
  corridorBand?: 'short' | 'medium' | 'long';
}

export interface CostShareSuggestion {
  amountPence: number;
  weeklyAmountPence: number;
  agreement: string;
  disclaimer: string;
  assumptions: {
    baseFuelPencePerJourney: number;
    dayCount: number;
    contributingPassengers: number;
    corridorBand: 'short' | 'medium' | 'long';
  };
}

const BAND_BASE_PENCE = {
  short: 150,
  medium: 250,
  long: 400,
} as const;

export function suggestCostShare(input: CostShareSuggestionInput): CostShareSuggestion {
  const dayCount = Math.max(1, Math.min(7, input.dayCount || 1));
  const seats = Math.max(1, input.seatCount || 1);
  const members = Math.max(1, input.memberCount || 1);
  const corridorBand = input.corridorBand ?? 'medium';
  const base = BAND_BASE_PENCE[corridorBand];
  // Split running-cost estimate across passengers only (exclude one driver seat).
  const contributingPassengers = Math.max(1, Math.min(seats, members) - 1 || 1);
  const amountPence = Math.round(base / contributingPassengers);
  const weeklyAmountPence = amountPence * dayCount;

  return {
    amountPence,
    weeklyAmountPence,
    agreement:
      'Optional fuel and running-cost share between colleagues. Not a taxi fare and not driver earnings.',
    disclaimer:
      'Settle outside the app for now. Coleggo does not process payments and does not verify insurance or licensing.',
    assumptions: {
      baseFuelPencePerJourney: base,
      dayCount,
      contributingPassengers,
      corridorBand,
    },
  };
}
