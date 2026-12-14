import { NotificationPriority, NotificationType } from '@prisma/client';

describe('notification priority', () => {
  it('exposes the closed NotificationPriority set aligned with Flutter', () => {
    expect(Object.values(NotificationPriority).sort()).toEqual([
      'actionRequired',
      'normal',
      'urgent',
    ]);
  });

  it('keeps NotificationType available alongside priority', () => {
    expect(Object.values(NotificationType)).toContain('joinRequest');
    expect(Object.values(NotificationType)).toContain('backupDriver');
  });
});
