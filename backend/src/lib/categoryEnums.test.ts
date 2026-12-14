import { IncidentCategory, RequestType } from '@prisma/client';

describe('category enums', () => {
  it('exposes the closed RequestType and IncidentCategory sets', () => {
    expect(Object.values(RequestType)).toEqual(['join']);
    expect(Object.values(IncidentCategory).sort()).toEqual([
      'conduct',
      'other',
      'reliability',
      'safety',
    ]);
  });
});
