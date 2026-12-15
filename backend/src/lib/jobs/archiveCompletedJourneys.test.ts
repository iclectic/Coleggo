import { JourneyState } from '@prisma/client';
import { archiveCompletedJourneys } from './archiveCompletedJourneys';

describe('archiveCompletedJourneys', () => {
  it('archives completed journeys past their workplace window hours', async () => {
    const updates: Array<{ id: string; state: JourneyState }> = [];
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      journeyOccurrence: {
        findMany: jest.fn(async () => [
          {
            id: 'j-short',
            state: JourneyState.completed,
            driverMarkedCompleteAt: new Date('2026-12-15T08:00:00.000Z'),
            circle: {
              worksite: {
                workplace: { completedJourneyArchiveWindowHours: 2 },
              },
            },
          },
          {
            id: 'j-long',
            state: JourneyState.completed,
            driverMarkedCompleteAt: new Date('2026-12-15T08:00:00.000Z'),
            circle: {
              worksite: {
                workplace: { completedJourneyArchiveWindowHours: 12 },
              },
            },
          },
        ]),
        update: jest.fn(async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { state: JourneyState };
        }) => {
          updates.push({ id: where.id, state: data.state });
          return { id: where.id, ...data };
        }),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
          events.push(data);
          return data;
        }),
      },
    };

    const result = await archiveCompletedJourneys(prisma as never, {
      now: new Date('2026-12-15T11:00:00.000Z'),
      actorUserId: 'actor-1',
    });

    expect(result.archived).toBe(1);
    expect(result.journeyCount).toBe(1);
    expect(updates).toEqual([{ id: 'j-short', state: JourneyState.archived }]);
    expect(events).toEqual([
      expect.objectContaining({
        type: 'journey_completed_archived',
        actorUserId: 'actor-1',
        subjectType: 'journey',
        subjectId: 'j-short',
        payload: expect.objectContaining({
          archived: 1,
          journeyIds: ['j-short'],
        }),
      }),
    ]);
  });

  it('still records an audit when nothing is stale', async () => {
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      journeyOccurrence: {
        findMany: jest.fn(async () => []),
        update: jest.fn(),
      },
      domainEvent: {
        create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
          events.push(data);
          return data;
        }),
      },
    };

    const result = await archiveCompletedJourneys(prisma as never, {
      now: new Date('2026-12-15T11:00:00.000Z'),
    });

    expect(result.archived).toBe(0);
    expect(prisma.journeyOccurrence.update).not.toHaveBeenCalled();
    expect(events[0]).toMatchObject({
      type: 'journey_completed_archived',
      subjectId: 'completed-journey-archive',
      payload: expect.objectContaining({ archived: 0 }),
    });
  });
});
