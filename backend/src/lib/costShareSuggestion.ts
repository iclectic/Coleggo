/**
 * Rough optional cost-share suggestion for colleagues.
 * This is not a fare, not driver earnings, and not a marketplace price.
 */

import { CorridorBand } from '@prisma/client';

export interface CostShareSuggestionInput {
  dayCount: number;
  seatCount: number;
  memberCount: number;
  /** Optional rough corridor band: short / medium / long. */
  corridorBand?: CorridorBand;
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
    corridorBand: CorridorBand;
  };
}

const BAND_BASE_PENCE: Record<CorridorBand, number> = {
  [CorridorBand.short]: 150,
  [CorridorBand.medium]: 250,
  [CorridorBand.long]: 400,
};

export function suggestCostShare(input: CostShareSuggestionInput): CostShareSuggestion {
  const dayCount = Math.max(1, Math.min(7, input.dayCount || 1));
  const seats = Math.max(1, input.seatCount || 1);
  const members = Math.max(1, input.memberCount || 1);
  const corridorBand = input.corridorBand ?? CorridorBand.medium;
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

export const COST_SHARE_THANKS_DISCLAIMER =
  'Optional colleague cost-share only. Settle outside the app. Not a tip, fare, or driver earnings.';

/**
 * Soft cost-share reminder after a passenger thanks the driver.
 * Uses the Circle's agreed optional share; never invents a payment rail.
 */
export function composeThanksCostShareNudge(input: {
  thankedByMe?: boolean | null;
  costShareAgreement?: string | null;
  costShareAmountPence?: number | null;
}): {
  suggestCostShareAfterThanks: boolean;
  suggestCostShareAfterThanksLabel: string | null;
  costShareAgreement: string | null;
  costShareAmountPence: number | null;
  costShareDisclaimer: string | null;
} {
  const agreement = input.costShareAgreement?.trim() || null;
  const amountPence =
    typeof input.costShareAmountPence === 'number'
    && Number.isFinite(input.costShareAmountPence)
    && input.costShareAmountPence >= 0
      ? Math.round(input.costShareAmountPence)
      : null;
  const suggest =
    Boolean(input.thankedByMe)
    && Boolean(agreement);
  if (!suggest || !agreement) {
    return {
      suggestCostShareAfterThanks: false,
      suggestCostShareAfterThanksLabel: null,
      costShareAgreement: null,
      costShareAmountPence: null,
      costShareDisclaimer: null,
    };
  }
  const amountLabel = amountPence == null
    ? null
    : `About £${(amountPence / 100).toFixed(2)} per journey.`;
  const label = [
    'Thanks sent. This Circle has an optional colleague cost-share.',
    amountLabel,
    COST_SHARE_THANKS_DISCLAIMER,
  ].filter(Boolean).join(' ');
  return {
    suggestCostShareAfterThanks: true,
    suggestCostShareAfterThanksLabel: label,
    costShareAgreement: agreement,
    costShareAmountPence: amountPence,
    costShareDisclaimer: COST_SHARE_THANKS_DISCLAIMER,
  };
}
