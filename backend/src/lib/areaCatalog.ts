export type AreaCatalogEntry = {
  name: string;
  corridor: string;
};

/** Broad home-area labels for the Birmingham pilot corridor (no exact addresses). */
export const PILOT_AREA_CATALOG: AreaCatalogEntry[] = [
  { name: 'Bearwood', corridor: 'West Birmingham to city centre' },
  { name: 'Bournville', corridor: 'South Birmingham to city centre' },
  { name: 'Erdington', corridor: 'North Birmingham to city centre' },
  { name: 'Harborne', corridor: 'South-west Birmingham to city centre' },
  { name: 'Kings Heath', corridor: 'South Birmingham to city centre' },
  { name: 'Moseley', corridor: 'South-east Birmingham to city centre' },
  { name: 'Selly Oak', corridor: 'South-west Birmingham to city centre' },
  { name: 'Solihull', corridor: 'Solihull to Birmingham corridor' },
  { name: 'Sutton North', corridor: 'North Birmingham to city centre' },
  { name: 'Yardley', corridor: 'East Birmingham to city centre' },
];

export function mergeAreaCatalog(
  catalog: AreaCatalogEntry[],
  profileAreas: Array<{ homeArea: string; corridor: string }>,
): AreaCatalogEntry[] {
  const byName = new Map<string, string>();
  for (const entry of catalog) {
    byName.set(entry.name, entry.corridor);
  }
  for (const profile of profileAreas) {
    const name = profile.homeArea.trim();
    if (!name) continue;
    if (!byName.has(name)) {
      byName.set(name, profile.corridor.trim() || `${name} corridor`);
    }
  }
  return [...byName.entries()]
    .map(([name, corridor]) => ({ name, corridor }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
