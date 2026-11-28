import { evaluateAttestationHeader } from './deviceAttestation';

describe('evaluateAttestationHeader', () => {
  it('marks mock-ok as verified and mock-fail as rejected', () => {
    expect(evaluateAttestationHeader('mock-ok')).toBe('verified');
    expect(evaluateAttestationHeader('mock-fail')).toBe('rejected');
    expect(evaluateAttestationHeader(undefined)).toBe('unverified');
    expect(evaluateAttestationHeader('unknown-token')).toBe('unverified');
  });
});
