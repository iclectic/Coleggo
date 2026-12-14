/**
 * Mock device attestation for pilot builds.
 * Accepts `X-Coleggo-Attestation: mock-ok` as verified. Real Play Integrity / App Attest stay deferred.
 */

import { AttestationState } from '@prisma/client';

export type { AttestationState };

export function evaluateAttestationHeader(
  header: string | string[] | undefined,
): AttestationState {
  const value = Array.isArray(header) ? header[0] : header;
  if (!value || value.trim().length === 0) return AttestationState.unverified;
  if (value.trim() === 'mock-ok') return AttestationState.verified;
  if (value.trim() === 'mock-fail') return AttestationState.rejected;
  return AttestationState.unverified;
}
