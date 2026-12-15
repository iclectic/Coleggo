import { NotificationType } from '@prisma/client';

describe('notification types', () => {
  it('exposes the closed NotificationType set aligned with Flutter', () => {
    expect(Object.values(NotificationType).sort()).toEqual([
      'backupDriver',
      'cancellation',
      'confirmationReminder',
      'feedbackReminder',
      'joinRequest',
      'journeyConfirmation',
      'message',
      'system',
      'thanksReminder',
    ]);
  });
});
