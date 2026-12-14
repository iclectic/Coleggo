import { MembershipRole } from '@prisma/client';
import {
  assertCanLeaveCircle,
  assertCanNominateAsBackup,
  assertCanReceiveOrganiserTransfer,
  canLeaveCircle,
  canNominateAsBackup,
  canReceiveOrganiserTransfer,
  isLeadRole,
  leadRoleCount,
} from './membershipGuards';

describe('membershipGuards', () => {
  it('treats organiser and driver as lead roles', () => {
    expect(isLeadRole(MembershipRole.organiser)).toBe(true);
    expect(isLeadRole(MembershipRole.driver)).toBe(true);
    expect(isLeadRole(MembershipRole.passenger)).toBe(false);
    expect(isLeadRole(MembershipRole.backupDriver)).toBe(false);
  });

  it('allows sole lead to leave when they are the last member', () => {
    const memberships = [{ role: MembershipRole.organiser }];
    expect(canLeaveCircle(memberships[0], memberships)).toBe(true);
  });

  it('refuses sole lead leave while other members remain', () => {
    const memberships = [
      { role: MembershipRole.organiser },
      { role: MembershipRole.passenger },
    ];
    expect(canLeaveCircle(memberships[0], memberships)).toBe(false);
    expect(() => assertCanLeaveCircle(memberships[0], memberships)).toThrow(
      /only organiser/,
    );
  });

  it('allows leave when another lead remains', () => {
    const memberships = [
      { role: MembershipRole.organiser },
      { role: MembershipRole.driver },
      { role: MembershipRole.passenger },
    ];
    expect(leadRoleCount(memberships)).toBe(2);
    expect(canLeaveCircle(memberships[0], memberships)).toBe(true);
  });

  it('refuses demoting lead roles to backup driver', () => {
    expect(canNominateAsBackup(MembershipRole.passenger)).toBe(true);
    expect(canNominateAsBackup(MembershipRole.backupDriver)).toBe(true);
    expect(canNominateAsBackup(MembershipRole.organiser)).toBe(false);
    expect(() => assertCanNominateAsBackup(MembershipRole.driver)).toThrow(
      /cannot be demoted/,
    );
  });

  it('allows transferring organiser responsibility to another member', () => {
    expect(
      canReceiveOrganiserTransfer('lead-1', {
        profileId: 'member-2',
        role: MembershipRole.passenger,
      }),
    ).toBe(true);
    expect(
      canReceiveOrganiserTransfer('lead-1', {
        profileId: 'lead-1',
        role: MembershipRole.organiser,
      }),
    ).toBe(false);
    expect(() =>
      assertCanReceiveOrganiserTransfer('lead-1', {
        profileId: 'lead-1',
        role: MembershipRole.organiser,
      }),
    ).toThrow(/Choose another member/);
  });
});
