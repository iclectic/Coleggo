import { RequestStatus } from '@prisma/client';

const allowedTransitions: Record<RequestStatus, RequestStatus[]> = {
  pending: ['accepted', 'declined', 'cancelled', 'expired'],
  accepted: [],
  declined: [],
  cancelled: [],
  expired: [],
};

export function canTransitionRequest(
  from: RequestStatus,
  to: RequestStatus,
): boolean {
  if (from === to) return true;
  return allowedTransitions[from].includes(to);
}

export function assertRequestTransition(
  from: RequestStatus,
  to: RequestStatus,
): void {
  if (!canTransitionRequest(from, to)) {
    throw new Error(`Invalid request transition from ${from} to ${to}`);
  }
}
