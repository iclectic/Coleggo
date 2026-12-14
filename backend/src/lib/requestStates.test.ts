import { RequestStatus } from '@prisma/client';
import {
  assertRequestTransition,
  canTransitionRequest,
} from './requestStates';

describe('requestStates', () => {
  it('allows organiser decisions from pending', () => {
    expect(canTransitionRequest('pending', 'accepted')).toBe(true);
    expect(canTransitionRequest('pending', 'declined')).toBe(true);
    expect(canTransitionRequest('pending', 'cancelled')).toBe(true);
    expect(canTransitionRequest('pending', 'expired')).toBe(true);
  });

  it('refuses reopening terminal request states', () => {
    expect(canTransitionRequest('accepted', 'pending')).toBe(false);
    expect(canTransitionRequest('declined', 'accepted')).toBe(false);
    expect(canTransitionRequest('cancelled', 'expired')).toBe(false);
    expect(canTransitionRequest('expired', 'pending')).toBe(false);
    expect(() => assertRequestTransition('accepted', 'declined')).toThrow(
      /Invalid request transition/,
    );
  });

  it('treats same-status as a no-op at the table layer', () => {
    expect(canTransitionRequest('accepted', 'accepted')).toBe(true);
  });
});
