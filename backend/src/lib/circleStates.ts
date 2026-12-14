import { CircleState } from '@prisma/client';

const allowedTransitions: Record<CircleState, CircleState[]> = {
  forming: ['active', 'full', 'paused', 'archived'],
  active: ['full', 'paused', 'archived'],
  full: ['active', 'paused', 'archived'],
  paused: ['active', 'full', 'archived'],
  archived: [],
};

export function canTransitionCircle(from: CircleState, to: CircleState): boolean {
  if (from === to) return true;
  return allowedTransitions[from].includes(to);
}

export function assertCircleTransition(from: CircleState, to: CircleState): void {
  if (!canTransitionCircle(from, to)) {
    throw new Error(`Invalid circle transition from ${from} to ${to}`);
  }
}
