import { AttendanceStatus } from '@prisma/client';
import {
  assertAttendanceTransition,
  canTransitionAttendance,
} from './attendanceStates';

describe('attendanceStates', () => {
  it('allows colleagues to move between travelling, notTravelling and unsure', () => {
    expect(canTransitionAttendance('unsure', 'travelling')).toBe(true);
    expect(canTransitionAttendance('travelling', 'notTravelling')).toBe(true);
    expect(canTransitionAttendance('notTravelling', 'unsure')).toBe(true);
  });

  it('treats no-op status updates as allowed', () => {
    for (const status of Object.values(AttendanceStatus)) {
      expect(canTransitionAttendance(status, status)).toBe(true);
      expect(() => assertAttendanceTransition(status, status)).not.toThrow();
    }
  });
});
