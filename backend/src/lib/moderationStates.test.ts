import { ModerationReportStatus } from '@prisma/client';
import {
  assertModerationTransition,
  canTransitionModeration,
} from './moderationStates';

describe('moderationStates', () => {
  it('allows facilitator flow from submitted to reviewed or dismissed', () => {
    expect(canTransitionModeration('submitted', 'reviewed')).toBe(true);
    expect(canTransitionModeration('submitted', 'dismissed')).toBe(true);
    expect(canTransitionModeration('submitted', 'escalated')).toBe(true);
  });

  it('refuses reopening a dismissed report', () => {
    expect(canTransitionModeration('dismissed', 'submitted')).toBe(false);
    expect(canTransitionModeration('dismissed', 'escalated')).toBe(false);
    expect(() => assertModerationTransition('dismissed', 'escalated')).toThrow(
      /Invalid moderation transition/,
    );
  });

  it('allows resolving an escalation to reviewed or dismissed', () => {
    expect(canTransitionModeration('escalated', 'reviewed')).toBe(true);
    expect(canTransitionModeration('escalated', 'dismissed')).toBe(true);
  });

  it('treats no-op status updates as allowed', () => {
    for (const status of Object.values(ModerationReportStatus)) {
      expect(canTransitionModeration(status, status)).toBe(true);
    }
  });
});
