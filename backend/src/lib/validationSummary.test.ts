import { ValidationTaskOutcome } from '@prisma/client';
import {
  renderValidationMarkdown,
  summariseValidationSessions,
  VALIDATION_TASK_OUTCOMES,
} from './validationSummary';

describe('validationSummary', () => {
  it('exposes the closed ValidationTaskOutcome set', () => {
    expect(VALIDATION_TASK_OUTCOMES.sort()).toEqual([
      ValidationTaskOutcome.completed,
      ValidationTaskOutcome.completed_with_help,
      ValidationTaskOutcome.not_completed,
    ].sort());
  });

  const sessions = [
    {
      participantAlias: 'P-001',
      device: 'Android',
      taskOutcomes: {
        privacy: 'completed',
        setup: 'completed',
        match: 'completed',
        join: 'completed',
        journey: 'completed_with_help',
        dataControl: 'completed',
        safetyLimits: 'completed',
      },
      observations: 'Needed a hint on backup',
      severity: 'low',
      recommendedAction: null,
      createdAt: new Date('2026-11-28T10:00:00Z'),
    },
    {
      participantAlias: 'P-002',
      device: 'iOS',
      taskOutcomes: {
        privacy: 'completed',
        setup: 'not_completed',
        match: 'completed',
        join: 'completed',
        journey: 'completed',
        dataControl: 'completed',
        safetyLimits: 'completed',
      },
      observations: null,
      severity: 'high',
      recommendedAction: 'Clarify onboarding copy',
      createdAt: new Date('2026-11-28T11:00:00Z'),
    },
  ];

  it('aggregates task outcomes and flags critical/high severity', () => {
    const summary = summariseValidationSessions(sessions);
    expect(summary.sessionCount).toBe(2);
    expect(summary.criticalOrHighCount).toBe(1);
    expect(summary.taskTotals.privacy.completed).toBe(2);
    expect(summary.rates.privacyIndependentRate).toBe(1);
    expect(summary.meetingCoreTarget).not.toBeNull();
  });

  it('renders a markdown export with aliases only', () => {
    const markdown = renderValidationMarkdown(sessions);
    expect(markdown).toContain('# Coleggo prototype validation export');
    expect(markdown).toContain('P-001');
    expect(markdown).not.toContain('@');
  });
});
