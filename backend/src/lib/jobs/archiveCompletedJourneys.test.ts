import { JourneyState } from '@prisma/client';
import { archiveCompletedJourneys } from './archiveCompletedJourneys';

describe('archiveCompletedJourneys', () => {
  it('archives completed journeys marked complete before the current UTC day', async () => {
    const updates: Array<{ id: string; state: JourneyState }> = [];
    const events: Array<Record<string, unknown>> = [];
    const prisma = {
      journeyOccurrence: {
        findMany: jest.fn(async () => [
          {
            id: 'j1',
            state: JourneyState.completed,
            driverMarkedCompleteAt: new Date('2026-12-15T08:00:00.000Z'),
          },
          {
            id: 'j2',
            state: JourneyState.completed,
            driverMarkedCompleteAt: new Date('2026-12-15T09:00:00.000Z'),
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
      now: new Date('2026-12-16T08:00:00.000Z'),
      actorUserId: 'actor-1',
    });

    expect(result.archived).toBe(2);
    expect(result.cutoff).toBe('2026-12-16T00:00:00.000Z');
    expect(result.journeyCount).toBe(2);
    expect(updates).toEqual([
      { id: 'j1', state: JourneyState.archived },
      { id: 'j2', state: JourneyState.archived },
    ]);
    expect(events).toEqual([
      expect.objectContaining({
        type: 'journey_completed_archived',
        actorUserId: 'actor-1',
        subjectType: 'journey',
        subjectId: 'j1',
        payload: expect.objectContaining({
          archived: 2,
          cutoff: '2026-12-16T00:00:00.000Z',
          journeyIds: ['j1', 'j2'],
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
      now: new Date('2026-12-16T08:00:00.000Z'),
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
