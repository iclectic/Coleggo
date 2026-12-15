import {
  composeThanksCostShareNudge,
  suggestCostShare,
} from './costShareSuggestion';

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

describe('composeThanksCostShareNudge', () => {
  it('prompts only after thanks when the Circle has an optional cost-share', () => {
    expect(
      composeThanksCostShareNudge({
        thankedByMe: true,
        costShareAgreement:
          'Optional fuel and running-cost share between colleagues.',
        costShareAmountPence: 250,
      }),
    ).toEqual(
      expect.objectContaining({
        suggestCostShareAfterThanks: true,
        costShareAmountPence: 250,
        suggestCostShareAfterThanksLabel: expect.stringContaining(
          'About £2.50 per journey',
        ),
      }),
    );
    expect(
      composeThanksCostShareNudge({
        thankedByMe: false,
        costShareAgreement: 'Optional fuel share',
        costShareAmountPence: 250,
      }).suggestCostShareAfterThanks,
    ).toBe(false);
    expect(
      composeThanksCostShareNudge({
        thankedByMe: true,
        costShareAgreement: null,
        costShareAmountPence: 250,
      }).suggestCostShareAfterThanks,
    ).toBe(false);
  });
});
