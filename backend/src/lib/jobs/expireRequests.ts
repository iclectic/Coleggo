import { RequestStatus, type PrismaClient } from '@prisma/client';
import { REQUEST_TTL_MS, isRequestPastExpiry } from '../requestExpiry';
import { assertRequestTransition } from '../requestStates';

export async function expirePendingRequests(
  prisma: PrismaClient,
  options?: { now?: Date; ttlMs?: number },
) {
  const now = options?.now ?? new Date();
  const ttlMs = options?.ttlMs ?? REQUEST_TTL_MS;
  const cutoff = new Date(now.getTime() - ttlMs);

  const pending = await prisma.commuteRequest.findMany({
    where: {
      status: RequestStatus.pending,
      createdAt: { lte: cutoff },
    },
  });

  let expired = 0;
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
        type: 'request.expired',
        actorUserId: null,
        subjectType: 'commuteRequest',
        subjectId: request.id,
        payload: { circleId: request.circleId, requesterId: request.requesterId },
      },
    });
    expired += 1;
  }

  return { expired };
}
