import { AttendanceStatus } from '@prisma/client';

/** Colleagues may change their mind freely until the journey is closed. */
const allowedTransitions: Record<AttendanceStatus, AttendanceStatus[]> = {
  travelling: ['notTravelling', 'unsure'],
  notTravelling: ['travelling', 'unsure'],
  unsure: ['travelling', 'notTravelling'],
};

export function canTransitionAttendance(
  from: AttendanceStatus,
  to: AttendanceStatus,
): boolean {
  if (from === to) return true;
  return allowedTransitions[from].includes(to);
}

export function assertAttendanceTransition(
  from: AttendanceStatus,
  to: AttendanceStatus,
): void {
  if (!canTransitionAttendance(from, to)) {
    throw new Error(`Invalid attendance transition from ${from} to ${to}`);
  }
}
