import { CommuteFeedbackTag } from '@prisma/client';
import { isPastWorkingDay, workingDayExpiresAt } from './workingDayExpiry';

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
  /** Behavioural tags the viewer left about this colleague. */
  tags?: CommuteFeedbackTag[];
  /** Human-readable labels for those tags. */
  tagLabels?: string[];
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

/**
 * Peer feedback stays actionable until the start of the next UTC day after
 * submission (end of that working day).
 */
export function commuteFeedbackExpiresAt(updatedAt: Date | string): Date {
  return workingDayExpiresAt(updatedAt);
}

/** True when peer feedback is past the end of its UTC working day. */
export function isCommuteFeedbackExpired(
  updatedAt: Date | string | null | undefined,
  now: Date = new Date(),
): boolean {
  return isPastWorkingDay(updatedAt, now);
}

/**
 * True when every active Circle member has left non-expired peer feedback
 * about every other active member (at least two members required).
 */
export function areAllPeerFeedbackSettled(input: {
  memberships?: Array<{
    profileId: string;
    paused?: boolean | null;
  }> | null;
  feedback?: Array<{
    fromProfileId: string;
    aboutProfileId: string;
    updatedAt?: Date | string | null;
  }> | null;
  now?: Date;
}): boolean {
  const now = input.now ?? new Date();
  const active = (input.memberships ?? []).filter((member) => !member.paused);
  if (active.length < 2) return false;
  const settledPairs = new Set(
    (input.feedback ?? [])
      .filter((row) => !isCommuteFeedbackExpired(row.updatedAt, now))
      .map((row) => `${row.fromProfileId}:${row.aboutProfileId}`),
  );
  for (const from of active) {
    for (const about of active) {
      if (from.profileId === about.profileId) continue;
      if (!settledPairs.has(`${from.profileId}:${about.profileId}`)) {
        return false;
      }
    }
  }
  return true;
}

export function buildCommuteFeedbackTargets(input: {
  currentProfileId: string;
  members: Array<{ profileId: string; firstName: string }>;
  submittedAboutIds: Iterable<string>;
  submittedAtByProfileId?: Record<string, string | Date | null | undefined>;
  submittedTagsByProfileId?: Record<
    string,
    Iterable<CommuteFeedbackTag | string> | null | undefined
  >;
  /** When set, rows past the working-day boundary are treated as not submitted. */
  now?: Date;
}): CommuteFeedbackTarget[] {
  const now = input.now ?? new Date();
  const submittedAtByProfileId = input.submittedAtByProfileId ?? {};
  const submittedTagsByProfileId = input.submittedTagsByProfileId ?? {};
  const knownTags = new Set(COMMUTE_FEEDBACK_TAGS as readonly string[]);
  const activeSubmitted = new Set(
    [...input.submittedAboutIds].filter((profileId) => {
      const rawSubmittedAt = submittedAtByProfileId[profileId];
      return !isCommuteFeedbackExpired(rawSubmittedAt, now);
    }),
  );
  return input.members
    .filter((member) => member.profileId !== input.currentProfileId)
    .map((member) => {
      const rawSubmittedAt = submittedAtByProfileId[member.profileId];
      const submittedAt = rawSubmittedAt == null
        ? null
        : rawSubmittedAt instanceof Date
          ? rawSubmittedAt.toISOString()
          : String(rawSubmittedAt);
      const alreadySubmitted = activeSubmitted.has(member.profileId);
      const rawTags = submittedTagsByProfileId[member.profileId];
      const tags = alreadySubmitted && rawTags
        ? [...new Set(
          [...rawTags]
            .map((tag) => String(tag))
            .filter((tag): tag is CommuteFeedbackTag => knownTags.has(tag)),
        )]
        : [];
      return {
        profileId: member.profileId,
        firstName: member.firstName,
        alreadySubmitted,
        submittedAt: alreadySubmitted ? submittedAt : null,
        submittedAgeLabel: null,
        tags,
        tagLabels: tags.map((tag) => commuteFeedbackTagLabel(tag)),
      };
    });
}
