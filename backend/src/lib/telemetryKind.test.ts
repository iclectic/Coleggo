import { TelemetryKind } from '@prisma/client';

describe('telemetry kind', () => {
  it('exposes the closed TelemetryKind set', () => {
    expect(Object.values(TelemetryKind).sort()).toEqual([
      'breadcrumb',
      'crash',
      'diagnostic',
      'error',
    ]);
  });
});
