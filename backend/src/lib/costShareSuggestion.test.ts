import { suggestCostShare } from './costShareSuggestion';

describe('suggestCostShare', () => {
  it('splits a rough running-cost band across passengers, not as a fare', () => {
    const suggestion = suggestCostShare({
      dayCount: 5,
      seatCount: 3,
      memberCount: 3,
      corridorBand: 'medium',
    });
    expect(suggestion.amountPence).toBe(125);
    expect(suggestion.weeklyAmountPence).toBe(625);
    expect(suggestion.agreement.toLowerCase()).toContain('colleagues');
    expect(suggestion.disclaimer.toLowerCase()).toContain('does not process payments');
  });
});
