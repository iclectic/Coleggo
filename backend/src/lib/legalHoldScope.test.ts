import { LegalHoldScope } from '@prisma/client';

describe('legal hold scope', () => {
  it('exposes the closed LegalHoldScope set', () => {
    expect(Object.values(LegalHoldScope).sort()).toEqual([
      'global',
      'user',
      'workplace',
    ]);
  });
});
