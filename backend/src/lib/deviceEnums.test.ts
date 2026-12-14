import { AttestationState, PushPlatform } from '@prisma/client';
import { evaluateAttestationHeader } from './deviceAttestation';

describe('device enums', () => {
  it('exposes the closed PushPlatform set', () => {
    expect(Object.values(PushPlatform).sort()).toEqual([
      'android',
      'ios',
      'mock',
      'web',
    ]);
  });

  it('exposes the closed AttestationState set', () => {
    expect(Object.values(AttestationState).sort()).toEqual([
      'rejected',
      'unverified',
      'verified',
    ]);
  });

  it('maps mock attestation headers onto AttestationState', () => {
    expect(evaluateAttestationHeader('mock-ok')).toBe(AttestationState.verified);
    expect(evaluateAttestationHeader('mock-fail')).toBe(AttestationState.rejected);
    expect(evaluateAttestationHeader(undefined)).toBe(AttestationState.unverified);
  });
});
