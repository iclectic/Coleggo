import { IncidentStatus } from '@prisma/client';
import {
  assertIncidentTransition,
  canTransitionIncident,
} from './incidentStates';

describe('incidentStates', () => {
  it('allows facilitator flow from submitted through acknowledgement to resolved', () => {
    expect(canTransitionIncident('submitted', 'acknowledged')).toBe(true);
    expect(canTransitionIncident('acknowledged', 'resolved')).toBe(true);
  });

  it('refuses reopening a resolved incident', () => {
    expect(canTransitionIncident('resolved', 'submitted')).toBe(false);
    expect(canTransitionIncident('resolved', 'acknowledged')).toBe(false);
    expect(() => assertIncidentTransition('resolved', 'submitted')).toThrow(
      /Invalid incident transition/,
    );
  });

  it('allows de-escalation back to acknowledged', () => {
    expect(canTransitionIncident('escalated', 'acknowledged')).toBe(true);
    expect(canTransitionIncident('escalated', 'resolved')).toBe(true);
  });

  it('treats no-op status updates as allowed', () => {
    for (const status of Object.values(IncidentStatus)) {
      expect(canTransitionIncident(status, status)).toBe(true);
    }
  });
});
