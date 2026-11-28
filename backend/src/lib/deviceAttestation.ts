/**
 * Mock device attestation for pilot builds.
 * Accepts `X-Coleggo-Attestation: mock-ok` as verified. Real Play Integrity / App Attest stay deferred.
 */

export type AttestationState = 'verified' | 'unverified' | 'rejected';

export function evaluateAttestationHeader(
  header: string | string[] | undefined,
): AttestationState {
  const value = Array.isArray(header) ? header[0] : header;
  if (!value || value.trim().length === 0) return 'unverified';
  if (value.trim() === 'mock-ok') return 'verified';
  if (value.trim() === 'mock-fail') return 'rejected';
  return 'unverified';
}
