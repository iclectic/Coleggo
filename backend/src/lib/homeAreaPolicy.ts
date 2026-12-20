/** Broad neighbourhood or town labels only. Exact home addresses are rejected. */
export const HOME_AREA_MAX_LENGTH = 60;

const STREET_WORD =
  /\b(street|st|road|rd|avenue|ave|lane|ln|drive|dr|close|way|court|place|terrace|crescent|boulevard|blvd)\b/i;

export function normaliseHomeArea(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function looksLikeExactHomeAddress(value: string): boolean {
  const text = normaliseHomeArea(value);
  if (!text) return false;
  if (text.length > HOME_AREA_MAX_LENGTH) return true;
  if (/\b(flat|apartment|apt|unit)\s*\d+/i.test(text)) return true;
  if (/\d/.test(text) && STREET_WORD.test(text)) return true;
  if (/^\d+[a-z]?\s+\S+/i.test(text)) return true;
  return false;
}

export function homeAreaValidationError(value: string): string | null {
  const text = normaliseHomeArea(value);
  if (!text) return 'Enter a broad home area, such as a neighbourhood or town.';
  if (looksLikeExactHomeAddress(text)) {
    return 'Use a broad area or town name. Do not enter a street address.';
  }
  return null;
}
