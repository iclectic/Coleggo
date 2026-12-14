-- Close free-string domain event subject types.
CREATE TYPE "DomainEventSubjectType" AS ENUM (
  'user',
  'circle',
  'journey',
  'commuteRequest',
  'message',
  'message_moderation_report',
  'incident',
  'worksite'
);

ALTER TABLE "domain_events"
  ALTER COLUMN "subjectType" TYPE "DomainEventSubjectType"
  USING (
    CASE
      WHEN "subjectType" IN (
        'user',
        'circle',
        'journey',
        'commuteRequest',
        'message',
        'message_moderation_report',
        'incident',
        'worksite'
      ) THEN "subjectType"::"DomainEventSubjectType"
      WHEN "subjectType" IN ('request', 'commute_request') THEN 'commuteRequest'::"DomainEventSubjectType"
      WHEN "subjectType" IN ('moderation', 'moderation_report') THEN 'message_moderation_report'::"DomainEventSubjectType"
      WHEN "subjectType" IN ('account', 'profile') THEN 'user'::"DomainEventSubjectType"
      WHEN "subjectType" IN ('workplace') THEN 'worksite'::"DomainEventSubjectType"
      ELSE 'circle'::"DomainEventSubjectType"
    END
  );
