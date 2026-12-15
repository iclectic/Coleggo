/** Static Google Maps search URLs for public landmarks (never live GPS). */

export function buildPickupMapsUrl(input: {
  latitude: number;
  longitude: number;
  label?: string | null;
}): string {
  const label = input.label?.trim() ?? '';
  const query = label
    ? `${label}@${input.latitude},${input.longitude}`
    : `${input.latitude},${input.longitude}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildWorksiteMapsUrl(input: {
  worksiteName: string;
  workplaceName?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): string | null {
  const site = input.worksiteName.trim();
  if (!site && (input.latitude == null || input.longitude == null)) {
    return null;
  }
  if (input.latitude != null && input.longitude != null) {
    const query = site
      ? `${site}@${input.latitude},${input.longitude}`
      : `${input.latitude},${input.longitude}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }
  const workplace = input.workplaceName?.trim() ?? '';
  const query = !workplace
    ? site
    : site.toLowerCase().includes(workplace.toLowerCase())
      ? site
      : `${site}, ${workplace}`;
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
