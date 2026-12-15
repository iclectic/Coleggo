# Pilot densify neighbourhood public pickups for top commuting cities

**Date:** 15 December 2026  
**Branch:** `cursor/pilot-places-densify-1a1a`  
**Roadmap item:** 375

## Goal

Give the busiest commuting cities several recognisable neighbourhood and transit landmarks so Circles in Berlin, London, Paris, New York and peers are not stuck with only a single central station pin.

## Delivered

1. Densified curated landmarks for Berlin, London, Paris, New York, Munich, Amsterdam, Tokyo, Sydney, Lagos, Manchester and Dublin (each now has at least five public places)  
2. Catalogue grown to 136 worldwide meeting places  
3. Flutter offline catalogues regenerated to mirror the backend  

## Privacy

- Public stations, plazas and transit hubs only  
- Exact home addresses are never catalogued  

## Deferred

Live place-provider search; denser coverage for secondary catalogue cities.

## Proof

```bash
cd backend && npm test -- --testPathPattern='meetingPlaces'
```
