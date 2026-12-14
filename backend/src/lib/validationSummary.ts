/** Employer-safe / facilitator-safe aggregates from prototype validation sessions. */

import { ValidationTaskOutcome } from '@prisma/client';

export const VALIDATION_TASK_KEYS = [
  'privacy',
  'setup',
  'match',
  'join',
  'journey',
  'dataControl',
  'safetyLimits',
  'accountEntry',
  'linkedAccounts',
] as const;

export type ValidationTaskKey = (typeof VALIDATION_TASK_KEYS)[number];

export const VALIDATION_TASK_OUTCOMES = Object.values(ValidationTaskOutcome);

export interface ValidationSessionLike {
  participantAlias: string;
  device: string | null; // TelemetryPlatform enum value or legacy free string
  taskOutcomes: unknown;
  observations: string | null;
  severity: 'critical' | 'high' | 'medium' | 'low' | string | null;
  recommendedAction: string | null;
  createdAt: Date;
}

export function summariseValidationSessions(sessions: ValidationSessionLike[]) {
  const taskTotals: Record<string, { completed: number; helped: number; failed: number; total: number }> =
    {};
  for (const key of VALIDATION_TASK_KEYS) {
    taskTotals[key] = { completed: 0, helped: 0, failed: 0, total: 0 };
  }

  let criticalOrHigh = 0;
  for (const session of sessions) {
    if (session.severity === 'critical' || session.severity === 'high') {
      criticalOrHigh += 1;
    }
    const outcomes =
      session.taskOutcomes && typeof session.taskOutcomes === 'object'
        ? (session.taskOutcomes as Record<string, string>)
        : {};
    for (const key of VALIDATION_TASK_KEYS) {
      const outcome = outcomes[key];
      if (!outcome) continue;
      taskTotals[key].total += 1;
      if (outcome === ValidationTaskOutcome.completed) taskTotals[key].completed += 1;
      else if (outcome === ValidationTaskOutcome.completed_with_help) {
        taskTotals[key].helped += 1;
      } else if (outcome === ValidationTaskOutcome.not_completed) {
        taskTotals[key].failed += 1;
      }
    }
  }

  const independentRateFor = (key: ValidationTaskKey) => {
    const row = taskTotals[key];
    if (row.total === 0) return null;
    return row.completed / row.total;
  };

  const coreTasks: ValidationTaskKey[] = [
    'privacy',
    'setup',
    'match',
    'join',
    'journey',
  ];
  const coreRates = coreTasks
    .map(independentRateFor)
    .filter((value): value is number => value !== null);
  const coreIndependentRate =
    coreRates.length === 0
      ? null
      : coreRates.reduce((sum, value) => sum + value, 0) / coreRates.length;

  return {
    sessionCount: sessions.length,
    criticalOrHighCount: criticalOrHigh,
    taskTotals,
    targets: {
      coreIndependentMin: 0.8,
      privacyComprehensionMin: 0.9,
      safetyLimitsMin: 0.9,
      dataControlMin: 0.8,
    },
    rates: {
      coreIndependentRate,
      privacyIndependentRate: independentRateFor('privacy'),
      safetyLimitsIndependentRate: independentRateFor('safetyLimits'),
      dataControlIndependentRate: independentRateFor('dataControl'),
    },
    meetingCoreTarget:
      coreIndependentRate === null ? null : coreIndependentRate >= 0.8,
  };
}

export function renderValidationMarkdown(sessions: ValidationSessionLike[]): string {
  const summary = summariseValidationSessions(sessions);
  const lines = [
    '# Coleggo prototype validation export',
    '',
    `Sessions: ${summary.sessionCount}`,
    `Critical/high severity sessions: ${summary.criticalOrHighCount}`,
    `Core independent completion rate: ${formatRate(summary.rates.coreIndependentRate)}`,
    '',
    '## Sessions',
    '',
  ];
  for (const session of sessions) {
    lines.push(`### ${session.participantAlias}`);
    lines.push(`- Device: ${session.device ?? 'unspecified'}`);
    lines.push(`- Severity: ${session.severity ?? 'unspecified'}`);
    lines.push(`- Recorded: ${session.createdAt.toISOString()}`);
    if (session.observations) lines.push(`- Observations: ${session.observations}`);
    if (session.recommendedAction) {
      lines.push(`- Recommended action: ${session.recommendedAction}`);
    }
    const outcomes =
      session.taskOutcomes && typeof session.taskOutcomes === 'object'
        ? (session.taskOutcomes as Record<string, string>)
        : {};
    for (const [task, outcome] of Object.entries(outcomes)) {
      lines.push(`- Task ${task}: ${outcome}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

function formatRate(value: number | null): string {
  if (value === null) return 'not enough data';
  return `${(value * 100).toFixed(0)}%`;
}
