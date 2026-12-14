import {
  DomainEventSubjectType,
  DomainEventType,
  type Prisma,
} from '@prisma/client';
import { prisma } from './prisma';

export { DomainEventSubjectType, DomainEventType };

export async function recordEvent(input: {
  type: DomainEventType;
  actorUserId?: string | null;
  subjectType: DomainEventSubjectType;
  subjectId: string;
  payload?: Prisma.InputJsonObject;
}) {
  return prisma.domainEvent.create({
    data: {
      type: input.type,
      actorUserId: input.actorUserId ?? null,
      subjectType: input.subjectType,
      subjectId: input.subjectId,
      payload: input.payload ?? {},
    },
  });
}
