import { JourneyState } from '@prisma/client';
import {
  advanceConfirmationWindows,
  shouldMarkJourneyMissed,
} from './confirmationWindows';

jest.mock('../notifyUser', () => ({
  notifyUser: jest.fn(async () => ({ id: 'notif-1' })),
}));

describe('confirmationWindows overnight missed math', () => {
  it('marks same-day windows missed after scheduledFor', () => {
    const scheduledFor = new Date('2026-11-28T07:00:00.000Z');
    const now = new Date('2026-11-28T07:05:00.000Z');
    expect(shouldMarkJourneyMissed(scheduledFor, '07:00-07:20', now)).toBe(true);
  });

  it('keeps overnight journeys open until window end', () => {
    const scheduledFor = new Date('2026-11-27T22:00:00.000Z');
    const duringWindow = new Date('2026-11-28T01:00:00.000Z');
    expect(
      shouldMarkJourneyMissed(scheduledFor, '22:00-06:00', duringWindow),
    ).toBe(false);

    const afterWindow = new Date('2026-11-28T06:30:00.000Z');
    expect(
      shouldMarkJourneyMissed(scheduledFor, '22:00-06:00', afterWindow),
    ).toBe(true);
  });

  it('does not mark future journeys as missed', () => {
    const scheduledFor = new Date('2026-11-28T22:00:00.000Z');
    const now = new Date('2026-11-28T10:00:00.000Z');
    expect(shouldMarkJourneyMissed(scheduledFor, '22:00-06:00', now)).toBe(false);
  });
});

describe('advanceConfirmationWindows audit events', () => {
  it('records journey_confirmation_opened when the window opens', async () => {
    const now = new Date('2026-11-27T12:00:00.000Z');
    const upcoming = {
      id: 'journey-open',
      circleId: 'circle-1',
      state: JourneyState.scheduled,
      scheduledFor: new Date('2026-11-28T07:00:00.000Z'),
      circle: {
        name: 'Quayside Morning',
        memberships: [{ profile: { userId: 'user-1' } }],
      },
    };
    const events: Array<{ type: string; subjectId: string; actorUserId: string | null }> = [];
    const prisma = {
      journeyOccurrence: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce([upcoming])
          .mockResolvedValueOnce([]),
        update: jest.fn(async () => ({
          ...upcoming,
          state: JourneyState.awaitingConfirmation,
        })),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: {
          data: { type: string; subjectId: string; actorUserId: string | null };
        }) => {
          events.push({
            type: data.type,
            subjectId: data.subjectId,
            actorUserId: data.actorUserId,
          });
          return data;
        }),
      },
    };

    const result = await advanceConfirmationWindows(prisma as never, {
      now,
      actorUserId: 'user-facilitator',
    });
    expect(result.opened).toBe(1);
    expect(result.reminded).toBe(1);
    expect(events).toEqual([
      {
        type: 'journey_confirmation_opened',
        subjectId: 'journey-open',
        actorUserId: 'user-facilitator',
      },
    ]);
  });

  it('records journey_missed when unresolved past journeys expire', async () => {
    const now = new Date('2026-11-28T08:00:00.000Z');
    const past = {
      id: 'journey-past',
      circleId: 'circle-1',
      state: JourneyState.awaitingConfirmation,
      scheduledFor: new Date('2026-11-28T07:00:00.000Z'),
      circle: { departureWindow: '07:00-07:20' },
    };
    const events: Array<{ type: string; subjectId: string; actorUserId: string | null }> = [];
    const prisma = {
      journeyOccurrence: {
        findMany: jest
          .fn()
          .mockResolvedValueOnce([])
          .mockResolvedValueOnce([past]),
        update: jest.fn(async () => ({ ...past, state: JourneyState.missed })),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: {
          data: { type: string; subjectId: string; actorUserId: string | null };
        }) => {
          events.push({
            type: data.type,
            subjectId: data.subjectId,
            actorUserId: data.actorUserId,
          });
          return data;
        }),
      },
    };

    const result = await advanceConfirmationWindows(prisma as never, {
      now,
      actorUserId: 'user-facilitator',
    });
    expect(result.missed).toBe(1);
    expect(events).toEqual([
      {
        type: 'journey_missed',
        subjectId: 'journey-past',
        actorUserId: 'user-facilitator',
      },
    ]);
  });
});
