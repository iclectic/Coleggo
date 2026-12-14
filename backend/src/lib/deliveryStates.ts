import { MessageDeliveryState } from '@prisma/client';

const allowedTransitions: Record<MessageDeliveryState, MessageDeliveryState[]> = {
  // Escalation after a prior review may still remove a restored message.
  stored: ['flagged', 'removed'],
  flagged: ['stored', 'removed'],
  removed: [],
};

export function canTransitionDelivery(
  from: MessageDeliveryState,
  to: MessageDeliveryState,
): boolean {
  if (from === to) return true;
  return allowedTransitions[from].includes(to);
}

export function assertDeliveryTransition(
  from: MessageDeliveryState,
  to: MessageDeliveryState,
): void {
  if (!canTransitionDelivery(from, to)) {
    throw new Error(`Invalid message delivery transition from ${from} to ${to}`);
  }
}
