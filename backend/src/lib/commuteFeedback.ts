import { CommuteFeedbackTag } from '@prisma/client';

export const COMMUTE_FEEDBACK_TAGS = Object.values(CommuteFeedbackTag);

export const POSITIVE_COMMUTE_FEEDBACK_TAGS: readonly CommuteFeedbackTag[] = [
  CommuteFeedbackTag.ready_on_time,
  CommuteFeedbackTag.clear_communication,
  CommuteFeedbackTag.respectful,
  CommuteFeedbackTag.helped_circle_run,
];

export const WARNING_COMMUTE_FEEDBACK_TAGS: readonly CommuteFeedbackTag[] = [
  CommuteFeedbackTag.late_without_notice,
  CommuteFeedbackTag.missed_agreed_plan,
];

export type CommuteFeedbackTarget = {
  profileId: string;
  firstName: string;
  alreadySubmitted: boolean;
  /** When the viewer submitted feedback about this colleague, if known. */
  submittedAt?: string | null;
  /** Relative age for that submission, for example "about 5 minutes ago". */
  submittedAgeLabel?: string | null;
};

export type CommuteFeedbackTagOption = {
  id: CommuteFeedbackTag;
  label: string;
  warning: boolean;
};

export function commuteFeedbackTagLabel(tag: CommuteFeedbackTag): string {
  switch (tag) {
    case CommuteFeedbackTag.ready_on_time:
      return 'Ready on time';
    case CommuteFeedbackTag.clear_communication:
      return 'Clear communication';
    case CommuteFeedbackTag.respectful:
      return 'Respectful';
    case CommuteFeedbackTag.helped_circle_run:
      return 'Helped the Circle run smoothly';
    case CommuteFeedbackTag.late_without_notice:
      return 'Late without notice';
    case CommuteFeedbackTag.missed_agreed_plan:
      return 'Missed the agreed plan';
    default:
      return tag;
  }
}

export function listCommuteFeedbackTagOptions(): CommuteFeedbackTagOption[] {
  return COMMUTE_FEEDBACK_TAGS.map((id) => ({
    id,
    label: commuteFeedbackTagLabel(id),
    warning: (WARNING_COMMUTE_FEEDBACK_TAGS as readonly CommuteFeedbackTag[]).includes(id),
  }));
}

export function isPositiveCommuteFeedbackTag(tag: CommuteFeedbackTag): boolean {
  return (POSITIVE_COMMUTE_FEEDBACK_TAGS as readonly CommuteFeedbackTag[]).includes(tag);
}

export function buildCommuteFeedbackTargets(input: {
  currentProfileId: string;
  members: Array<{ profileId: string; firstName: string }>;
  submittedAboutIds: Iterable<string>;
  submittedAtByProfileId?: Record<string, string | Date | null | undefined>;
}): CommuteFeedbackTarget[] {
  const submitted = new Set(input.submittedAboutIds);
  const submittedAtByProfileId = input.submittedAtByProfileId ?? {};
  return input.members
    .filter((member) => member.profileId !== input.currentProfileId)
    .map((member) => {
      const rawSubmittedAt = submittedAtByProfileId[member.profileId];
      const submittedAt = rawSubmittedAt == null
        ? null
        : rawSubmittedAt instanceof Date
          ? rawSubmittedAt.toISOString()
          : String(rawSubmittedAt);
      return {
        profileId: member.profileId,
        firstName: member.firstName,
        alreadySubmitted: submitted.has(member.profileId),
        submittedAt: submitted.has(member.profileId) ? submittedAt : null,
        submittedAgeLabel: null,
      };
    });
}
