import { CommuteFeedbackTag } from '@prisma/client';
import {
  buildCommuteFeedbackTargets,
  commuteFeedbackTagLabel,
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

  it('builds peer feedback targets excluding self', () => {
    const targets = buildCommuteFeedbackTargets({
      currentProfileId: 'me',
      members: [
        { profileId: 'me', firstName: 'Alex' },
        { profileId: 'p2', firstName: 'Blair' },
        { profileId: 'p3', firstName: 'Casey' },
      ],
      submittedAboutIds: ['p2'],
    });
    expect(targets).toEqual([
      { profileId: 'p2', firstName: 'Blair', alreadySubmitted: true },
      { profileId: 'p3', firstName: 'Casey', alreadySubmitted: false },
    ]);
  });
});
