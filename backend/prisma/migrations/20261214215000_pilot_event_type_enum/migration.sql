-- Close free-string domain event types (dots become underscores).
CREATE TYPE "DomainEventType" AS ENUM (
  'membership_join_requested',
  'membership_accepted',
  'membership_left',
  'membership_paused',
  'membership_organiser_transferred',
  'request_expired',
  'attendance_confirmed',
  'journey_cancelled',
  'journey_backup_selected',
  'moderation_reported',
  'moderation_reviewed',
  'moderation_escalated',
  'incident_reported',
  'incident_updated',
  'circle_seats_updated',
  'circle_departure_window_updated',
  'circle_days_updated',
  'circle_meeting_point_updated',
  'circle_cost_share_cleared',
  'circle_cost_share_updated',
  'circle_backup_nominated',
  'auth_social_registered',
  'auth_social_linked',
  'auth_social_unlinked',
  'auth_account_registered',
  'auth_password_set',
  'auth_password_changed',
  'account_exported',
  'account_delete_blocked',
  'account_deleted',
  'metrics_efficiency_viewed',
  'metrics_efficiency_exported',
  'metrics_capacity_hints_viewed'
);

ALTER TABLE "domain_events"
  ALTER COLUMN "type" TYPE "DomainEventType"
  USING (
    CASE replace("type", '.', '_')
      WHEN 'membership_join_requested' THEN 'membership_join_requested'::"DomainEventType"
      WHEN 'membership_accepted' THEN 'membership_accepted'::"DomainEventType"
      WHEN 'membership_left' THEN 'membership_left'::"DomainEventType"
      WHEN 'membership_paused' THEN 'membership_paused'::"DomainEventType"
      WHEN 'membership_organiser_transferred' THEN 'membership_organiser_transferred'::"DomainEventType"
      WHEN 'request_expired' THEN 'request_expired'::"DomainEventType"
      WHEN 'attendance_confirmed' THEN 'attendance_confirmed'::"DomainEventType"
      WHEN 'journey_cancelled' THEN 'journey_cancelled'::"DomainEventType"
      WHEN 'journey_backup_selected' THEN 'journey_backup_selected'::"DomainEventType"
      WHEN 'moderation_reported' THEN 'moderation_reported'::"DomainEventType"
      WHEN 'moderation_reviewed' THEN 'moderation_reviewed'::"DomainEventType"
      WHEN 'moderation_escalated' THEN 'moderation_escalated'::"DomainEventType"
      WHEN 'incident_reported' THEN 'incident_reported'::"DomainEventType"
      WHEN 'incident_updated' THEN 'incident_updated'::"DomainEventType"
      WHEN 'circle_seats_updated' THEN 'circle_seats_updated'::"DomainEventType"
      WHEN 'circle_departure_window_updated' THEN 'circle_departure_window_updated'::"DomainEventType"
      WHEN 'circle_days_updated' THEN 'circle_days_updated'::"DomainEventType"
      WHEN 'circle_meeting_point_updated' THEN 'circle_meeting_point_updated'::"DomainEventType"
      WHEN 'circle_cost_share_cleared' THEN 'circle_cost_share_cleared'::"DomainEventType"
      WHEN 'circle_cost_share_updated' THEN 'circle_cost_share_updated'::"DomainEventType"
      WHEN 'circle_backup_nominated' THEN 'circle_backup_nominated'::"DomainEventType"
      WHEN 'auth_social_registered' THEN 'auth_social_registered'::"DomainEventType"
      WHEN 'auth_social_linked' THEN 'auth_social_linked'::"DomainEventType"
      WHEN 'auth_social_unlinked' THEN 'auth_social_unlinked'::"DomainEventType"
      WHEN 'auth_account_registered' THEN 'auth_account_registered'::"DomainEventType"
      WHEN 'auth_password_set' THEN 'auth_password_set'::"DomainEventType"
      WHEN 'auth_password_changed' THEN 'auth_password_changed'::"DomainEventType"
      WHEN 'account_exported' THEN 'account_exported'::"DomainEventType"
      WHEN 'account_delete_blocked' THEN 'account_delete_blocked'::"DomainEventType"
      WHEN 'account_deleted' THEN 'account_deleted'::"DomainEventType"
      WHEN 'metrics_efficiency_viewed' THEN 'metrics_efficiency_viewed'::"DomainEventType"
      WHEN 'metrics_efficiency_exported' THEN 'metrics_efficiency_exported'::"DomainEventType"
      WHEN 'metrics_capacity_hints_viewed' THEN 'metrics_capacity_hints_viewed'::"DomainEventType"
      ELSE 'membership_join_requested'::"DomainEventType"
    END
  );
