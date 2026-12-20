import { PILOT_AREA_CATALOG, mergeAreaCatalog } from './areaCatalog';

describe('areaCatalog', () => {
  it('keeps the pilot Birmingham area set', () => {
    expect(PILOT_AREA_CATALOG.map((entry) => entry.name)).toContain('Moseley');
    expect(PILOT_AREA_CATALOG).toHaveLength(10);
  });

  it('merges worksite profile areas without dropping the pilot catalog', () => {
    const merged = mergeAreaCatalog(PILOT_AREA_CATALOG, [
      { homeArea: 'Digbeth', corridor: 'Digbeth to quayside' },
      { homeArea: 'Moseley', corridor: 'ignored duplicate' },
    ]);
    expect(merged.some((entry) => entry.name === 'Digbeth')).toBe(true);
    expect(merged.find((entry) => entry.name === 'Moseley')?.corridor).toBe(
      'South-east Birmingham to city centre',
    );
  });

  it('builds a worksite catalogue from colleague areas alone', () => {
    const merged = mergeAreaCatalog([], [
      { homeArea: 'East Legon', corridor: 'East Legon to Airport City' },
      { homeArea: 'Osu', corridor: 'Osu to Airport City' },
    ]);
    expect(merged.map((entry) => entry.name)).toEqual(['East Legon', 'Osu']);
    expect(merged.some((entry) => entry.name === 'Moseley')).toBe(false);
  });
});
