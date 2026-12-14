import { DomainEventType } from '@prisma/client';

describe('domain event types', () => {
  it('exposes the closed DomainEventType set', () => {
    expect(Object.values(DomainEventType)).toContain('membership_join_requested');
    expect(Object.values(DomainEventType)).toContain('request_expired');
    expect(Object.values(DomainEventType)).toContain('request_cancelled');
    expect(Object.values(DomainEventType)).toContain('request_declined');
    expect(Object.values(DomainEventType)).toContain('journey_confirmation_opened');
    expect(Object.values(DomainEventType)).toContain('journey_missed');
    expect(Object.values(DomainEventType)).toContain('journeys_generated');
    expect(Object.values(DomainEventType)).toContain('workplace_invitation_rotated');
    expect(Object.values(DomainEventType)).toContain('workplace_verified');
    expect(Object.values(DomainEventType)).toContain('preferences_updated');
    expect(Object.values(DomainEventType)).toContain('retention_applied');
    expect(Object.values(DomainEventType)).toContain('auth_password_set');
    expect(Object.values(DomainEventType)).toContain('metrics_capacity_hints_viewed');
    expect(Object.values(DomainEventType)).toContain('circle_created');
    expect(Object.values(DomainEventType)).toContain('message_sent');
    expect(Object.values(DomainEventType)).toContain('push_device_registered');
    expect(Object.values(DomainEventType)).toContain('push_device_removed');
    expect(Object.values(DomainEventType)).toContain('validation_session_recorded');
    expect(Object.values(DomainEventType)).toContain('validation_session_updated');
    expect(Object.values(DomainEventType)).toContain('legal_hold_placed');
    expect(Object.values(DomainEventType)).toContain('legal_hold_released');
    expect(Object.values(DomainEventType)).toContain('workplace_invitation_resolved');
    expect(Object.values(DomainEventType)).toContain('push_test_sent');
    expect(Object.values(DomainEventType)).toContain('workplace_invitation_resolve_failed');
    expect(Object.values(DomainEventType)).toContain('auth_login_succeeded');
    expect(Object.values(DomainEventType)).toContain('auth_login_failed');
    expect(Object.values(DomainEventType)).toContain('auth_token_refreshed');
    expect(Object.values(DomainEventType)).toContain('auth_token_refresh_failed');
    expect(Object.values(DomainEventType)).toContain('circle_paused');
    expect(Object.values(DomainEventType)).toContain('circle_resumed');
    expect(Object.values(DomainEventType)).toContain('circle_archived');
    expect(Object.values(DomainEventType)).toHaveLength(60);
  });
});
