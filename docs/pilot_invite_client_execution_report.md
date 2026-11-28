# Pilot invite client execution report

**Date:** 28 November 2026  
**Branch:** `cursor/pilot-invite-client-1a1a`

## Goal

Let colleagues join via employer invitation codes and let facilitators view/rotate the workplace code in-app.

## Delivered

1. `GET /workplaces/me/invitation`  
2. `POST /workplaces/me/invitation/rotate`  
3. Flutter workplace search invitation-code redeem flow  
4. Settings invitation screen with copy/rotate  
5. Phase 2 coverage for resolve/rotate  
6. Docs / roadmap truth-up  

## Proof

```bash
cd backend && npm test
```
