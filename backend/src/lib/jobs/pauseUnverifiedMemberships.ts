import {
  DomainEventSubjectType,
  DomainEventType,
  NotificationPriority,
  NotificationType,
  type PrismaClient,
} from '@prisma/client';
import { notifyUser } from '../notifyUser';
import { WORKPLACE_VERIFICATION_LAPSED_PAUSE_REASON } from '../resumeVerifiedMemberships';
import { isVerificationCurrent } from '../workplaceAccess';

export async function pauseUnverifiedMemberships(
  prisma: PrismaClient,
  options?: { now?: Date; actorUserId?: string | null },
) {
  const now = options?.now ?? new Date();
  const actorUserId = options?.actorUserId ?? null;

  const memberships = await prisma.circleMembership.findMany({
    where: { paused: false },
    include: {
      profile: {
        include: { worksite: { include: { workplace: true } } },
      },
      circle: { select: { id: true, name: true } },
    },
  });

  let paused = 0;
  let notified = 0;
  for (const membership of memberships) {
    if (isVerificationCurrent(membership.profile, membership.profile.worksite.workplace, now)) {
      continue;
    }
    await prisma.circleMembership.update({
      where: { id: membership.id },
      data: {
        paused: true,
        pauseReason: WORKPLACE_VERIFICATION_LAPSED_PAUSE_REASON,
      },
    });
    await prisma.domainEvent.create({
      data: {
        type: DomainEventType.membership_paused,
        actorUserId,
        subjectType: DomainEventSubjectType.circle,
        subjectId: membership.circleId,
        payload: {
          membershipId: membership.id,
          profileId: membership.profileId,
          reason: WORKPLACE_VERIFICATION_LAPSED_PAUSE_REASON,
        },
      },
    });
    await notifyUser({
      userId: membership.profile.userId,
      type: NotificationType.system,
      title: 'Circle participation paused',
      body: `Your place in ${membership.circle.name} is paused until you renew workplace verification.`,
      priority: NotificationPriority.actionRequired,
    });
    paused += 1;
    notified += 1;
  }

  return { paused, notified };
}
