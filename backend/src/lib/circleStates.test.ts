import { CircleState } from '@prisma/client';
import { assertCircleTransition, canTransitionCircle } from './circleStates';

describe('circleStates', () => {
  it('allows pause and resume between active and paused', () => {
    expect(canTransitionCircle('active', 'paused')).toBe(true);
    expect(canTransitionCircle('paused', 'active')).toBe(true);
    expect(canTransitionCircle('paused', 'full')).toBe(true);
  });

  it('refuses leaving archived', () => {
    expect(canTransitionCircle('archived', 'active')).toBe(false);
    expect(() => assertCircleTransition('archived', 'active')).toThrow(
      /Invalid circle transition/,
    );
  });

  it('allows archiving from live states', () => {
    for (const from of ['forming', 'active', 'full', 'paused'] as CircleState[]) {
      expect(canTransitionCircle(from, 'archived')).toBe(true);
    }
  });
});
