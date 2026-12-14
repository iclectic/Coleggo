/** Default pending join-request lifetime (7 days). */
export const REQUEST_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Absolute expiry timestamp derived from request creation time. */
export function requestExpiresAt(
  createdAt: Date,
  ttlMs: number = REQUEST_TTL_MS,
): Date {
  return new Date(createdAt.getTime() + ttlMs);
}

/** True when a pending request created at `createdAt` is past its TTL. */
export function isRequestPastExpiry(
  createdAt: Date,
  now: Date = new Date(),
  ttlMs: number = REQUEST_TTL_MS,
): boolean {
  return createdAt.getTime() <= now.getTime() - ttlMs;
}
