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
}): CommuteFeedbackTarget[] {
  const submitted = new Set(input.submittedAboutIds);
  return input.members
    .filter((member) => member.profileId !== input.currentProfileId)
    .map((member) => ({
      profileId: member.profileId,
      firstName: member.firstName,
      alreadySubmitted: submitted.has(member.profileId),
    }));
}
