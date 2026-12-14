import { IncidentStatus } from '@prisma/client';

const allowedTransitions: Record<IncidentStatus, IncidentStatus[]> = {
  submitted: ['acknowledged', 'resolved', 'escalated'],
  acknowledged: ['resolved', 'escalated'],
  resolved: [],
  escalated: ['resolved', 'acknowledged'],
};

export function canTransitionIncident(
  from: IncidentStatus,
  to: IncidentStatus,
): boolean {
  if (from === to) return true;
  return allowedTransitions[from].includes(to);
}

export function assertIncidentTransition(
  from: IncidentStatus,
  to: IncidentStatus,
): void {
  if (!canTransitionIncident(from, to)) {
    throw new Error(`Invalid incident transition from ${from} to ${to}`);
  }
}
