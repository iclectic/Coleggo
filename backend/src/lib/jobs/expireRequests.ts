import { RequestStatus, type PrismaClient } from '@prisma/client';

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function expirePendingRequests(
  prisma: PrismaClient,
  options?: { now?: Date; ttlMs?: number },
) {
  const now = options?.now ?? new Date();
  const cutoff = new Date(now.getTime() - (options?.ttlMs ?? DEFAULT_TTL_MS));
  const result = await prisma.commuteRequest.updateMany({
    where: {
      status: RequestStatus.pending,
      createdAt: { lte: cutoff },
    },
    data: { status: RequestStatus.expired },
  });
  return { expired: result.count };
}
