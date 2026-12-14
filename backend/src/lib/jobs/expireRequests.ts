import {
  DomainEventSubjectType,
  DomainEventType,
  NotificationPriority,
  NotificationType,
  RequestStatus,
  type PrismaClient,
} from '@prisma/client';
import { notifyUser } from '../notifyUser';
import { REQUEST_TTL_MS, isRequestPastExpiry } from '../requestExpiry';
import { assertRequestTransition } from '../requestStates';

export async function expirePendingRequests(
  prisma: PrismaClient,
  options?: { now?: Date; ttlMs?: number; actorUserId?: string | null },
) {
  const now = options?.now ?? new Date();
  const ttlMs = options?.ttlMs ?? REQUEST_TTL_MS;
  const actorUserId = options?.actorUserId ?? null;
  const cutoff = new Date(now.getTime() - ttlMs);

  const pending = await prisma.commuteRequest.findMany({
    where: {
      status: RequestStatus.pending,
      createdAt: { lte: cutoff },
    },
    include: {
      circle: { select: { name: true } },
    },
  });

  let expired = 0;
  let notified = 0;
  for (const request of pending) {
    if (!isRequestPastExpiry(request.createdAt, now, ttlMs)) {
      continue;
    }
    assertRequestTransition(request.status, RequestStatus.expired);
    await prisma.commuteRequest.update({
      where: { id: request.id },
      data: { status: RequestStatus.expired },
    });
    await prisma.domainEvent.create({
      data: {
        type: DomainEventType.request_expired,
        actorUserId,
        subjectType: DomainEventSubjectType.commuteRequest,
        subjectId: request.id,
        payload: { circleId: request.circleId, requesterId: request.requesterId },
      },
    });
    await notifyUser({
      userId: request.requesterId,
      type: NotificationType.joinRequest,
      title: 'Circle request expired',
      body: `Your request to join ${request.circle.name} expired before a decision.`,
      priority: NotificationPriority.normal,
    });
    expired += 1;
    notified += 1;
  }

  return { expired, notified };
}
