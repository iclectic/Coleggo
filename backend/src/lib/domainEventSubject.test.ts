import { DomainEventSubjectType } from '@prisma/client';

describe('domain event subject types', () => {
  it('exposes the closed DomainEventSubjectType set', () => {
    expect(Object.values(DomainEventSubjectType).sort()).toEqual([
      'circle',
      'commuteRequest',
      'incident',
      'journey',
      'legal_hold',
      'message',
      'message_moderation_report',
      'user',
      'validation_session',
      'worksite',
    ]);
  });
});
