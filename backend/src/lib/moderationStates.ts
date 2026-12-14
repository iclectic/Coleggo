import { ModerationReportStatus } from '@prisma/client';

const allowedTransitions: Record<ModerationReportStatus, ModerationReportStatus[]> = {
  submitted: ['reviewed', 'dismissed', 'escalated'],
  reviewed: ['escalated', 'dismissed'],
  dismissed: [],
  escalated: ['reviewed', 'dismissed'],
};

export function canTransitionModeration(
  from: ModerationReportStatus,
  to: ModerationReportStatus,
): boolean {
  if (from === to) return true;
  return allowedTransitions[from].includes(to);
}

export function assertModerationTransition(
  from: ModerationReportStatus,
  to: ModerationReportStatus,
): void {
  if (!canTransitionModeration(from, to)) {
    throw new Error(`Invalid moderation transition from ${from} to ${to}`);
  }
}
