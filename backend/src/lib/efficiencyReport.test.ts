import { renderEfficiencyMarkdown, type EfficiencyMetricsPayload } from './efficiencyReport';

describe('renderEfficiencyMarkdown', () => {
  it('renders employer-safe tables without home locations', () => {
    const payload: EfficiencyMetricsPayload = {
      worksiteId: 'central_exchange',
      metrics: {
        activeCircles: 2,
        circleFillRate: 0.75,
        confirmationRate: 0.8,
        lateCancellationRate: 0.1,
        medianTimeToConfirmMinutes: 12,
        backupCoverage: 0.7,
        verificationIntegrity: 1,
        corridorDensity: [{ corridor: 'Solihull corridor', commuterCount: 4 }],
        capacityHints: [
          {
            corridor: 'Solihull corridor',
            message: 'Under-served on Tue/Thu evenings',
            underServedDays: [2, 4],
            underServedLabels: ['Tue', 'Thu'],
            demand: 5,
            seatSupply: 3,
            gap: 2,
          },
        ],
      },
    };

    const markdown = renderEfficiencyMarkdown(payload);
    expect(markdown).toContain('# Coleggo corridor efficiency');
    expect(markdown).toContain('central_exchange');
    expect(markdown).toContain('75%');
    expect(markdown).toContain('Solihull corridor');
    expect(markdown).not.toMatch(/home address|\blat\b|\blng\b|exact home/i);
  });
});
