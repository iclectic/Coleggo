import { LegalHoldScope } from '@prisma/client';
import { prisma } from './prisma';

export async function hasActiveLegalHold(input: {
  userId?: string;
  workplaceId?: string;
}): Promise<boolean> {
  const orClauses: Array<{
    scope: LegalHoldScope;
    subjectId?: string | null;
  }> = [
    { scope: LegalHoldScope.global, subjectId: null },
  ];
  if (input.userId) {
    orClauses.push({ scope: LegalHoldScope.user, subjectId: input.userId });
  }
  if (input.workplaceId) {
    orClauses.push({
      scope: LegalHoldScope.workplace,
      subjectId: input.workplaceId,
    });
  }
  const hold = await prisma.legalHold.findFirst({
    where: {
      active: true,
      OR: orClauses,
    },
  });
  return !!hold;
}
