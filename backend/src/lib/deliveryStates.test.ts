import { MessageDeliveryState } from '@prisma/client';
import {
  assertDeliveryTransition,
  canTransitionDelivery,
} from './deliveryStates';

describe('deliveryStates', () => {
  it('allows flagging, restoring, and removing messages through moderation', () => {
    expect(canTransitionDelivery('stored', 'flagged')).toBe(true);
    expect(canTransitionDelivery('flagged', 'stored')).toBe(true);
    expect(canTransitionDelivery('flagged', 'removed')).toBe(true);
    expect(canTransitionDelivery('stored', 'removed')).toBe(true);
  });

  it('refuses restoring a removed message', () => {
    expect(canTransitionDelivery('removed', 'stored')).toBe(false);
    expect(canTransitionDelivery('removed', 'flagged')).toBe(false);
    expect(() => assertDeliveryTransition('removed', 'stored')).toThrow(
      /Invalid message delivery transition/,
    );
  });

  it('treats no-op status updates as allowed', () => {
    for (const status of Object.values(MessageDeliveryState)) {
      expect(canTransitionDelivery(status, status)).toBe(true);
    }
  });
});
