import {
  DomainEventSubjectType,
  DomainEventType,
  NotificationPriority,
  NotificationType,
} from '@prisma/client';
import { notifyUser } from './notifyUser';
import { prisma } from './prisma';

export const WORKPLACE_VERIFICATION_LAPSED_PAUSE_REASON =
  'workplace_verification_lapsed';

/**
 * Resume Circles that were auto-paused only because workplace verification lapsed.
 * Manual user pauses are left alone.
 */
export async function resumeMembershipsAfterVerification(options: {
  profileId: string;
  userId: string;
  actorUserId?: string | null;
}): Promise<{ resumed: number }> {
  const memberships = await prisma.circleMembership.findMany({
    where: {
      profileId: options.profileId,
      paused: true,
      pauseReason: WORKPLACE_VERIFICATION_LAPSED_PAUSE_REASON,
    },
    include: { circle: { select: { id: true, name: true } } },
  });

  let resumed = 0;
  for (const membership of memberships) {
    await prisma.circleMembership.update({
      where: { id: membership.id },
      data: { paused: false, pauseReason: null },
    });
    await prisma.domainEvent.create({
      data: {
        type: DomainEventType.membership_paused,
        actorUserId: options.actorUserId ?? options.userId,
        subjectType: DomainEventSubjectType.circle,
        subjectId: membership.circleId,
        payload: {
          membershipId: membership.id,
          profileId: membership.profileId,
          paused: false,
          reason: 'workplace_verification_renewed',
        },
      },
    });
    await notifyUser({
      userId: options.userId,
      type: NotificationType.system,
      title: 'Circle participation resumed',
      body: `Your place in ${membership.circle.name} is active again after workplace verification.`,
      priority: NotificationPriority.normal,
    });
    resumed += 1;
  }

  return { resumed };
}
