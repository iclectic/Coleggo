import { CommuteFeedbackTag } from '@prisma/client';
import {
  areAllPeerFeedbackSettled,
  buildCommuteFeedbackTargets,
  commuteFeedbackExpiresAt,
  commuteFeedbackTagLabel,
  isCommuteFeedbackExpired,
  isPositiveCommuteFeedbackTag,
  listCommuteFeedbackTagOptions,
} from './commuteFeedback';

describe('commuteFeedback', () => {
  it('lists behavioural tags without star scores', () => {
    const options = listCommuteFeedbackTagOptions();
    expect(options).toHaveLength(6);
    expect(options.map((item) => item.id)).toContain(CommuteFeedbackTag.ready_on_time);
    expect(options.every((item) => item.label.length > 0)).toBe(true);
    expect(commuteFeedbackTagLabel(CommuteFeedbackTag.respectful)).toBe('Respectful');
    expect(isPositiveCommuteFeedbackTag(CommuteFeedbackTag.ready_on_time)).toBe(true);
    expect(isPositiveCommuteFeedbackTag(CommuteFeedbackTag.late_without_notice)).toBe(false);
  });

  it('expires peer feedback at the start of the next UTC day', () => {
    expect(commuteFeedbackExpiresAt('2026-12-15T07:48:00.000Z').toISOString()).toBe(
      '2026-12-16T00:00:00.000Z',
    );
    expect(isCommuteFeedbackExpired('2026-12-15T07:48:00.000Z', new Date('2026-12-15T23:59:00.000Z')))
      .toBe(false);
    expect(isCommuteFeedbackExpired('2026-12-15T07:48:00.000Z', new Date('2026-12-16T00:00:00.000Z')))
      .toBe(true);
  });

  it('builds peer feedback targets excluding self', () => {
    const targets = buildCommuteFeedbackTargets({
      currentProfileId: 'me',
      members: [
        { profileId: 'me', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Blair' },
        { profileId: 'p3', firstName: 'Casey' },
      ],
      submittedAboutIds: ['p2'],
      submittedAtByProfileId: {
        p2: '2026-12-15T07:48:00.000Z',
      },
      submittedTagsByProfileId: {
        p2: [CommuteFeedbackTag.ready_on_time, CommuteFeedbackTag.respectful],
      },
      now: new Date('2026-12-15T12:00:00.000Z'),
    });
    expect(targets).toEqual([
      {
        profileId: 'p2',
        firstName: 'Blair',
        alreadySubmitted: true,
        submittedAt: '2026-12-15T07:48:00.000Z',
        submittedAgeLabel: null,
        tags: [CommuteFeedbackTag.ready_on_time, CommuteFeedbackTag.respectful],
        tagLabels: ['Ready on time', 'Respectful'],
      },
      {
        profileId: 'p3',
        firstName: 'Casey',
        alreadySubmitted: false,
        submittedAt: null,
        submittedAgeLabel: null,
        tags: [],
        tagLabels: [],
      },
    ]);
  });

  it('hides tags once the working day has ended', () => {
    const targets = buildCommuteFeedbackTargets({
      currentProfileId: 'me',
      members: [
        { profileId: 'me', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Blair' },
      ],
      submittedAboutIds: ['p2'],
      submittedAtByProfileId: {
        p2: '2026-12-15T07:48:00.000Z',
      },
      submittedTagsByProfileId: {
        p2: [CommuteFeedbackTag.ready_on_time],
      },
      now: new Date('2026-12-16T00:00:00.000Z'),
    });
    expect(targets[0]).toMatchObject({
      profileId: 'p2',
      alreadySubmitted: false,
      submittedAt: null,
      tags: [],
      tagLabels: [],
    });
  });

  it('detects when every active member has left peer feedback', () => {
    const now = new Date('2026-12-15T12:00:00.000Z');
    expect(
      areAllPeerFeedbackSettled({
        memberships: [
          { profileId: 'p1' },
          { profileId: 'p2' },
          { profileId: 'p3', paused: true },
        ],
        feedback: [
          {
            fromProfileId: 'p1',
            aboutProfileId: 'p2',
            updatedAt: '2026-12-15T08:00:00.000Z',
          },
          {
            fromProfileId: 'p2',
            aboutProfileId: 'p1',
            updatedAt: '2026-12-15T08:05:00.000Z',
          },
        ],
        now,
      }),
    ).toBe(true);
    expect(
      areAllPeerFeedbackSettled({
        memberships: [
          { profileId: 'p1' },
          { profileId: 'p2' },
        ],
        feedback: [
          {
            fromProfileId: 'p1',
            aboutProfileId: 'p2',
            updatedAt: '2026-12-15T08:00:00.000Z',
          },
        ],
        now,
      }),
    ).toBe(false);
  });
});
