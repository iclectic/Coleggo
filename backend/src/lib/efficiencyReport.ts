import { AttendanceStatus, JourneyState } from '@prisma/client';
import { buildCapacityHints } from './capacityHints';
import { computeLateCancellationRate, computeMedianTimeToConfirmMinutes } from './efficiencyMetrics';
import { prisma } from './prisma';

export type EfficiencyMetricsPayload = {
  worksiteId: string;
  metrics: {
    activeCircles: number;
    circleFillRate: number;
    confirmationRate: number;
    lateCancellationRate: number | null;
    medianTimeToConfirmMinutes: number | null;
    backupCoverage: number | null;
    verificationIntegrity: number;
    corridorDensity: Array<{ corridor: string; commuterCount: number }>;
    capacityHints: ReturnType<typeof buildCapacityHints>;
  };
};

export async function loadWorksiteEfficiency(
  userId: string,
): Promise<EfficiencyMetricsPayload | null> {
  const profile = await prisma.profile.findUnique({ where: { userId } });
  if (!profile) return null;

  const circles = await prisma.commuteCircle.findMany({
    where: { worksiteId: profile.worksiteId, state: { in: ['active', 'full', 'paused'] } },
    include: {
      memberships: { include: { profile: true } },
      journeys: {
        include: {
          attendances: true,
          cancellations: true,
        },
      },
    },
  });

  const activeCircles = circles.filter(
    (circle) => circle.state === 'active' || circle.state === 'full',
  ).length;
  let seatCapacity = 0;
  let occupiedSeats = 0;
  let expectedAttendances = 0;
  let confirmedAttendances = 0;
  let cancelledJourneys = 0;
  let cancelledWithBackup = 0;
  const metricJourneys = [];

  for (const circle of circles) {
    if (circle.state !== 'active' && circle.state !== 'full') continue;
    seatCapacity += circle.seats;
    occupiedSeats += Math.min(circle.memberships.length, circle.seats);

    for (const journey of circle.journeys) {
      metricJourneys.push(journey);
      expectedAttendances += journey.attendances.length;
      confirmedAttendances += journey.attendances.filter(
        (attendance) => attendance.status === AttendanceStatus.travelling,
      ).length;

      if (journey.state === JourneyState.cancelled) {
        cancelledJourneys += 1;
        const hasBackup = circle.journeys.some(
          (other) =>
            other.id !== journey.id
            && other.scheduledFor.getTime() === journey.scheduledFor.getTime()
            && other.state !== JourneyState.cancelled
            && other.driverId
            && other.driverId !== journey.driverId,
        );
        if (hasBackup) cancelledWithBackup += 1;
      }
    }
  }

  const verifiedProfiles = await prisma.profile.count({
    where: { worksiteId: profile.worksiteId, workplaceVerified: true },
  });
  const totalProfiles = await prisma.profile.count({
    where: { worksiteId: profile.worksiteId },
  });

  const corridorGroups = await prisma.profile.groupBy({
    by: ['corridor'],
    where: { worksiteId: profile.worksiteId },
    _count: { corridor: true },
  });

  const worksiteProfiles = await prisma.profile.findMany({
    where: { worksiteId: profile.worksiteId },
    select: { corridor: true, days: true },
  });
  const capacityHints = buildCapacityHints({
    profiles: worksiteProfiles,
    circles: circles.map((circle) => {
      const corridors = circle.memberships.map((member) => member.profile.corridor);
      const corridorHint = corridors.sort((a, b) =>
        corridors.filter((value) => value === b).length
        - corridors.filter((value) => value === a).length)[0] ?? null;
      return {
        corridorHint,
        days: circle.days,
        seats: circle.seats,
      };
    }),
  });

  return {
    worksiteId: profile.worksiteId,
    metrics: {
      activeCircles,
      circleFillRate: seatCapacity === 0 ? 0 : occupiedSeats / seatCapacity,
      confirmationRate: expectedAttendances === 0 ? 0 : confirmedAttendances / expectedAttendances,
      lateCancellationRate: computeLateCancellationRate(metricJourneys),
      medianTimeToConfirmMinutes: computeMedianTimeToConfirmMinutes(metricJourneys),
      backupCoverage: cancelledJourneys === 0 ? null : cancelledWithBackup / cancelledJourneys,
      verificationIntegrity: totalProfiles === 0 ? 0 : verifiedProfiles / totalProfiles,
      corridorDensity: corridorGroups
        .map((group) => ({
          corridor: group.corridor,
          commuterCount: group._count.corridor,
        }))
        .sort((a, b) => b.commuterCount - a.commuterCount),
      capacityHints,
    },
  };
}

function pct(value: number | null | undefined): string {
  if (value == null) return 'Not enough data';
  return `${Math.round(value * 100)}%`;
}

/** Employer-safe markdown for facilities / pilot reporting. No home locations. */
export function renderEfficiencyMarkdown(payload: EfficiencyMetricsPayload): string {
  const { metrics, worksiteId } = payload;
  const lines = [
    '# Coleggo corridor efficiency',
    '',
    `Worksite: \`${worksiteId}\``,
    `Exported: ${new Date().toISOString()}`,
    '',
    'Employer-safe aggregates only. Individual home locations are never included.',
    '',
    '## Metrics',
    '',
    `| Metric | Value |`,
    `| --- | --- |`,
    `| Active Circles | ${metrics.activeCircles} |`,
    `| Circle fill rate | ${pct(metrics.circleFillRate)} |`,
    `| Confirmation rate | ${pct(metrics.confirmationRate)} |`,
    `| Late cancellation rate | ${pct(metrics.lateCancellationRate)} |`,
    `| Median time to confirm | ${
      metrics.medianTimeToConfirmMinutes == null
        ? 'Not enough data'
        : `${Math.round(metrics.medianTimeToConfirmMinutes)} minutes`
    } |`,
    `| Backup coverage | ${pct(metrics.backupCoverage)} |`,
    `| Verification integrity | ${pct(metrics.verificationIntegrity)} |`,
    '',
    '## Corridor density',
    '',
  ];

  if (metrics.corridorDensity.length === 0) {
    lines.push('_No corridor density yet._', '');
  } else {
    lines.push('| Corridor | Commuters |', '| --- | --- |');
    for (const row of metrics.corridorDensity) {
      lines.push(`| ${row.corridor} | ${row.commuterCount} |`);
    }
    lines.push('');
  }

  lines.push('## Capacity hints', '');
  if (metrics.capacityHints.length === 0) {
    lines.push('_No capacity hints yet._', '');
  } else {
    for (const hint of metrics.capacityHints) {
      const gap = 'gap' in hint && hint.gap != null ? ` (gap ${hint.gap})` : '';
      lines.push(`- **${hint.corridor ?? 'Corridor'}**: ${hint.message ?? ''}${gap}`);
    }
    lines.push('');
  }

  lines.push(
    '## Notes',
    '',
    '- These figures support green commuting and parking-pressure conversations with employers.',
    '- They are not a marketplace dashboard and must not be used for individual surveillance.',
    '',
  );
  return lines.join('\n');
}
