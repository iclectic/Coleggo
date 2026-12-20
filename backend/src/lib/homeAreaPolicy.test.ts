import {
  homeAreaValidationError,
  looksLikeExactHomeAddress,
  normaliseHomeArea,
} from './homeAreaPolicy';

describe('homeAreaPolicy', () => {
  it('accepts neighbourhood and town labels', () => {
    expect(homeAreaValidationError('Moseley')).toBeNull();
    expect(homeAreaValidationError('  East   Legon ')).toBeNull();
    expect(normaliseHomeArea('  East   Legon ')).toBe('East Legon');
    expect(looksLikeExactHomeAddress('Kreuzberg')).toBe(false);
  });

  it('rejects street addresses and overly long labels', () => {
    expect(looksLikeExactHomeAddress('12 High Street')).toBe(true);
    expect(looksLikeExactHomeAddress('Flat 4, Oak Road')).toBe(true);
    expect(homeAreaValidationError('')).toMatch(/broad home area/);
    expect(homeAreaValidationError('x'.repeat(61))).toMatch(/street address/);
  });
});
